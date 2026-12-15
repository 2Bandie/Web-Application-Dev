import type { Song } from "./types";
export const levels = ["easy", "normal", "hard", "expert"];
export function TrackPicker({
  songs,
  selected,
  setSelected,
}: {
  songs: Song[];
  selected: number;
  setSelected: (id: number) => void;
}) {
  return (
    <div className="track-options">
      {songs.map((s) => (
        <button
          className={`track ${selected === s.id ? "selected" : ""}`}
          key={s.id}
          data-level={s.difficulty}
          aria-pressed={selected === s.id}
          onClick={() => setSelected(s.id)}
        >
          <svg className="track-art" aria-hidden="true" viewBox="0 0 32 32">
            {[0, 1, 2, 3].map((bar) => (
              <rect
                key={bar}
                x={5 + bar * 6}
                y={22 - bar * 5}
                width="4"
                height={5 + bar * 5}
                rx="1"
                opacity={bar <= levels.indexOf(s.difficulty) ? 1 : 0.25}
              />
            ))}
          </svg>
          <span>
            <strong>{s.title}</strong>
            <small>
              {s.difficulty.toUpperCase()} · {s.bpm} BPM
              <br />
              {Math.round(s.duration_ms / 1000)} sec · {s.chart.length} notes
            </small>
          </span>
          <span className="radio-dot" />
        </button>
      ))}
    </div>
  );
}
