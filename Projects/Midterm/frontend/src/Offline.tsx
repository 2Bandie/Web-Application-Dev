import { useCallback, useEffect, useRef, useState } from "react";
import { Arena } from "./Arena";
import { TrackPicker, levels } from "./TrackPicker";
import { unlockAudio } from "./audio";
import { SongSchema, type Room } from "./types";
import type { HitBurst } from "./useSession";
import catalog from "./catalog.json";

const songs = SongSchema.array()
  .parse(catalog)
  .sort((a, b) => levels.indexOf(a.difficulty) - levels.indexOf(b.difficulty));
function bestScore(id: number) {
  try {
    return Number(localStorage.getItem("pulse.solo." + id)) || 0;
  } catch {
    return 0;
  }
}
export function Offline() {
  const [selected, setSelected] = useState(songs[0].id);
  const song = songs.find((s) => s.id === selected)!;
  const [room, setRoom] = useState<Room | null>(null);
  const [audio, setAudio] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [saved, setSaved] = useState(true);
  const [burst, setBurst] = useState<HitBurst | null>(null);
  const hits = useRef(new Set<number>());
  const pending = useRef(new Set<number>());
  const offset = useRef(0);
  const last = useRef(-1);
  const id = useRef(0);
  const miss = useCallback(() => {
    setBurst({ kind: "miss", id: ++id.current });
    setCombo(0);
  }, []);
  const hit = useCallback(
    (index: number) => {
      if (
        !room?.starts_at ||
        room.status !== "running" ||
        hits.current.has(index)
      )
        return;
      const delta = Math.abs(
        Date.now() - Date.parse(room.starts_at) - room.song.chart[index].time,
      );
      if (delta > 180) return miss();
      hits.current.add(index);
      const perfect = delta <= 80;
      setBurst({ kind: perfect ? "perfect" : "good", id: ++id.current });
      setScore((value) => value + (perfect ? 1000 : 600));
      const consecutive = index === last.current + 1;
      setCombo((value) => (consecutive ? value + 1 : 1));
      last.current = index;
    },
    [room, miss],
  );

  useEffect(() => {
    if (room?.status !== "running" || !room.starts_at) return;
    const end = Date.parse(room.starts_at) + room.song.duration_ms;
    const timer = setTimeout(() => {
      setRoom({ ...room, status: "finished" });
      try {
        localStorage.setItem(
          "pulse.solo." + song.id,
          String(Math.max(bestScore(song.id), score)),
        );
      } catch {
        setSaved(false);
      }
    }, end - Date.now());
    return () => clearTimeout(timer);
  }, [room, song, score]);

  async function start() {
    const sound = await unlockAudio().then(
      () => true,
      () => false,
    );
    setAudio(sound);
    hits.current.clear();
    last.current = -1;
    setScore(0);
    setCombo(0);
    setBurst(null);
    setRoom({
      song,
      code: String(++id.current),
      host_id: 0,
      participants: [],
      mode: "solo",
      status: "running",
      starts_at: new Date(Date.now() + 3000).toISOString(),
      paused_at: null,
    });
    window.scrollTo(0, 0);
  }
  function togglePause() {
    if (!room?.starts_at) return;
    const now = Date.now();
    if (room.paused_at) {
      const elapsed = Date.parse(room.paused_at) - Date.parse(room.starts_at);
      setRoom({
        ...room,
        status: "running",
        starts_at: new Date(now - elapsed).toISOString(),
        paused_at: null,
      });
    } else
      setRoom({
        ...room,
        status: "paused",
        paused_at: new Date(now).toISOString(),
      });
  }
  const finished = room?.status === "finished";
  return (
    <div className="app-shell offline">
      <header>
        <div className="brand">
          <span className="brand-mark">≋</span>PULSE
        </div>
        <strong>Offline solo</strong>
      </header>
      <main>
        {!room ? (
          <section className="panel">
            <h2>Pick your track</h2>
            <TrackPicker
              songs={songs}
              selected={selected}
              setSelected={setSelected}
            />
            <div className="solo-controls">
              <button onClick={start}>Play solo →</button>
              <strong>
                Personal best · {bestScore(selected).toLocaleString()} pts
              </strong>
            </div>
            <p>
              Press D, F, J, K or tap a lane as each note reaches the line. Best
              scores stay in this browser.
            </p>
          </section>
        ) : (
          <>
            <section className="panel">
              <h2>
                {song.title}
                {finished ? " · Track complete" : ""}
              </h2>
              <div className="solo-controls">
                <strong>{score.toLocaleString()} pts</strong>
                <span>{combo} combo</span>
                {finished && (
                  <strong>
                    {(score / (song.chart.length * 10)).toFixed(1)}% accuracy
                  </strong>
                )}
              </div>
              <div className="solo-controls">
                {!finished && (
                  <button onClick={togglePause}>
                    {room.paused_at ? "Resume" : "Pause"}
                  </button>
                )}
                <button onClick={start}>
                  {finished ? "Play again" : "Restart"}
                </button>
                <button className="secondary" onClick={() => setRoom(null)}>
                  {finished ? "Choose track" : "Quit"}
                </button>
              </div>
              {finished && (
                <p>
                  {saved
                    ? "Personal best · " +
                      bestScore(selected).toLocaleString() +
                      " pts"
                    : "Browser storage unavailable. Score could not be saved."}
                </p>
              )}
            </section>
            {!finished && (
              <Arena
                key={room.code}
                room={room}
                offset={offset}
                hitNotes={hits}
                pendingNotes={pending}
                hit={hit}
                miss={miss}
                burst={burst}
                enabled
                initialAudio={audio}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
