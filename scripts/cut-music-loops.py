"""Cuts the music loops in src/music from the stems of a Dead Agent song. Needs numpy and ffmpeg.

    python3 scripts/cut-music-loops.py "<folder of the unpacked remix pack>"

The trial (issue #201) uses "Subsystem (2020 Remaster)", 110 bpm, from the remix pack of Fight Like A
Robot V2. The pack is not in this repository: it is 1.1 GB, and Edward has it. The bar numbers below are the
ones in the pack's screenshot of the arrangement.

Each loop is eight bars of the song with every instrument that plays in them; the Neon Port's is put together
from several bars, after an intro that is played once. Each file holds the intro, if any, and the loop, with a little of its own end before it and a little of its own start after it, so the player can loop the
middle and the join is never at the edge of the file, where MP3 smears (src/music-score.ts has the same
padding).

The pack's two spoken samples and its game-audio sample (tracks 13 to 15) are left out: where they come
from has not been checked. The two effect returns are left out of the loops that start just after one of
those samples, since its echo would be in them.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

RATE = 44100
TEMPO = 110
BEATS_PER_BAR = 4
BARS = 8
BAR_SECONDS = BEATS_PER_BAR * 60 / TEMPO
# Seconds of the loop's own end before it and of its own start after it. Keep in step with src/music-score.ts.
PAD_SECONDS = 0.1
# Where bars that do not follow each other in the song meet, the last of the one fades into what led up to the
# next in the song, so the join sounds as that bar did. The loop's end meets its own first bar the same way.
JOIN_SECONDS = 0.02
# The highest peak a file may have.
PEAK = 0.97
BITRATE = "128k"

INSTRUMENTS = [
    "1-Group",
    "5-Massive",
    "6-Group",
    "9-Funk Saw Bass",
    "10-Cyclop",
    "11-LuSH-101",
    "12-Chorus & Strings Sweep Pad",
]
RETURNS = ["A-Percussion Hall", "B-Ample Space Delay"]
DRUMS = ["1-Group"]

def bars_from(first, count=BARS):
    return list(range(first, first + count))


# One loop for each district of the route and one for the Super Warden, in the order they are flown: its bars of
# the song, its loudness (LUFS), which climbs along the route (Edward, 2026-12-30: "A mix per district"), and
# whether the effect returns are in it. "drums" takes the drums from other bars than the rest. "intro" is played
# once before the loop, at the loop's gain; its length is in src/music-score.ts too.
LOOPS = {
    # The song's opening, whose drums play a bar and rest a bar, then its riff with drums that do not stop
    # (Edward, 2026-12-31: "after the intro music plays 4 bars, it kicks into a version without start-stop
    # drums"). The song has no such bars: its bass and guitar play the riff only in bars 9 to 11 and stop in 12.
    # The riff is two bars long, so bar 10 stands in for 12, over the steady drums of bars 13 to 20.
    "port": {
        "intro": bars_from(5, 4),
        "bars": [9, 10, 11, 10] * 2,
        "drums": bars_from(13),
        "loudness": -18.0,
        "returns": False,
    },
    # The first full statement of the bass line, with the drums.
    "yard": {"bars": bars_from(13), "loudness": -17.5, "returns": True},
    # The strings come in.
    "valley": {"bars": bars_from(37), "loudness": -17.0, "returns": False},
    # No bass: both synth leads, strings, guitar and the busiest drums.
    "reactor": {"bars": bars_from(45), "loudness": -16.5, "returns": True},
    # The second full pass, with everything but the strings.
    "crown": {"bars": bars_from(69), "loudness": -16.0, "returns": True},
    # Everything in the song at once.
    "boss": {"bars": bars_from(101), "loudness": -15.0, "returns": True},
}


def read_stem(folder, name):
    path = folder / f"subsystem {name}.wav"
    command = ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "2", "-ar", str(RATE), "-f", "f32le", "-"]
    raw = subprocess.run(command, capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)


def cut_bars(mix, bars, after):
    """The numbered `bars` of `mix` one after another, leading into the bar numbered `after`."""

    def sample_at(bar):
        return round((bar - 1) * BAR_SECONDS * RATE)

    join = round(JOIN_SECONDS * RATE)
    turn = np.linspace(0, np.pi / 2, join)[:, None]
    pieces = []
    for place, (bar, following) in enumerate(zip(bars, bars[1:] + [after])):
        # Lengths follow the bar's place in the loop, so rounding never adds up.
        length = sample_at(place + 2) - sample_at(place + 1)
        piece = mix[sample_at(bar) : sample_at(bar) + length].copy()
        if following != bar + 1:
            led_in = mix[sample_at(following) - join : sample_at(following)]
            piece[-join:] = piece[-join:] * np.cos(turn) + led_in * np.sin(turn)
        pieces.append(piece)
    return np.concatenate(pieces)


def loudness(samples):
    command = ["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-"]
    command += ["-af", "ebur128", "-f", "null", "-"]
    # Twice through, as the game loops it, so the meter's gate sees more than one pass.
    data = np.tile(samples, (2, 1)).astype(np.float32).tobytes()
    report = subprocess.run(command, input=data, capture_output=True, check=True).stderr.decode()
    return float(report.rsplit("I:", 1)[1].split("LUFS")[0])


def write_mp3(path, intro, loop):
    pad = round(PAD_SECONDS * RATE)
    padded = np.concatenate([loop[-pad:], intro, loop, loop[:pad]]).astype(np.float32)
    command = ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-"]
    command += ["-c:a", "libmp3lame", "-b:a", BITRATE, "-map_metadata", "-1", str(path)]
    subprocess.run(command, input=padded.tobytes(), check=True)


def main():
    folder = Path(sys.argv[1])
    out = Path(__file__).resolve().parent.parent / "src" / "music"
    out.mkdir(exist_ok=True)
    stems = {name: read_stem(folder, name) for name in INSTRUMENTS + RETURNS}
    for name, plan in LOOPS.items():
        parts = INSTRUMENTS + (RETURNS if plan["returns"] else [])
        drums = sum(stems[part] for part in parts if part in DRUMS)
        others = sum(stems[part] for part in parts if part not in DRUMS)
        bars, drum_bars = plan["bars"], plan.get("drums", plan["bars"])
        loop = cut_bars(others, bars, bars[0]) + cut_bars(drums, drum_bars, drum_bars[0])
        intro_bars = plan.get("intro", [])
        intro = np.zeros((0, 2))
        if intro_bars:
            intro = cut_bars(others, intro_bars, bars[0]) + cut_bars(drums, intro_bars, drum_bars[0])
        highest = max(np.abs(loop).max(), np.abs(intro).max(initial=0))
        gain = min(10 ** ((plan["loudness"] - loudness(loop)) / 20), PEAK / highest)
        write_mp3(out / f"{name}.mp3", intro * gain, loop * gain)
        size = (out / f"{name}.mp3").stat().st_size // 1024
        print(f"{name}: {loudness(loop * gain):.1f} LUFS, peak {highest * gain:.2f}, {size} KB")
        if intro_bars:
            print(f"  intro: {loudness(intro * gain):.1f} LUFS")


if __name__ == "__main__":
    main()
