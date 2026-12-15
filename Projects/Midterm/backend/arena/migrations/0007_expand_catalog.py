from django.db import migrations


def add_tracks(apps, schema_editor):
    Song = apps.get_model("arena", "Song")

    def track(title, difficulty, bpm, arrangement, phrases, form):
        # Each character is an eighth note. Digits select a lane and dots rest.
        score = "".join(phrases[section] for section in form)
        chart = [
            {"time": 1500 + round(step * 30000 / bpm), "lane": int(lane)}
            for step, lane in enumerate(score)
            if lane != "."
        ]
        Song.objects.get_or_create(
            title=title,
            defaults={
                "difficulty": difficulty,
                "bpm": bpm,
                "arrangement": arrangement,
                "chart": chart,
                "duration_ms": 3000 + round(len(score) * 30000 / bpm),
            },
        )

    track(
        "Daybreak", "easy", 96, "ambient",
        ["0.1.2...2.1.0...", "1.2.3...3.2.1...", "0.2.1.2.3.2.0..."],
        [0, 1, 0, 2, 1, 0],
    )
    track(
        "Sidewalk", "normal", 120, "house",
        ["0.2.1.230.2.1.2.", "3.2.1.203.1.2.1.", "0.1.230.2.1.320."],
        [0, 0, 1, 2, 0, 1, 2, 0],
    )
    track(
        "Crosswind", "hard", 144, "breakbeat",
        ["0.231.203.1.230.", "3.102.130.2.103.", "012.321.203.102."],
        [0, 1, 0, 2, 1, 0, 1, 2, 0, 1, 2, 2],
    )
    track(
        "Redline", "expert", 184, "breakbeat",
        ["021320312130231.", "312013021320312.", "0123210323013210"],
        [0, 1, 0, 2, 1, 0, 1, 2, 0, 1, 2, 2, 1, 0, 2, 2],
    )


class Migration(migrations.Migration):
    dependencies = [("arena", "0006_rename_afterglow_to_glow")]
    operations = [migrations.RunPython(add_tracks, migrations.RunPython.noop)]
