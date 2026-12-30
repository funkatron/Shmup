"""Cuts the music loops in src/music from the stems of a Dead Agent song. Needs numpy and ffmpeg.

    python3 scripts/cut-music-loops.py "<folder of the unpacked remix pack>"

The first trial (issue #201) uses "Subsystem (2020 Remaster)", 110 bpm, from the remix pack of Fight Like A
Robot V2. The pack is not in this repository: it is 1.1 GB, and Edward has it. The bar numbers below are the
ones in the pack's screenshot of the arrangement.

Each loop is eight bars. All the loops of one section are cut from the same bars and turned up or down
together, so they stay in balance when the game plays them on top of each other. Each file holds the loop
with a little of its own end before it and a little of its own start after it, so the player can loop the
middle and the join is never at the edge of the file, where MP3 smears (src/music-score.ts has the same
padding).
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
# The last of the loop fades into what led up to its first bar in the song, so the join sounds as that bar did.
JOIN_SECONDS = 0.02
# Loudness of a section with all its layers playing (LUFS), and the highest peak any one file may have.
LOUDNESS = -16.0
PEAK = 0.97
BITRATE = "160k"

SECTIONS = {
    # Bars 13 to 20: the first full statement of the bass line.
    "stage": {
        "bar": 13,
        "layers": {
            "stage-base": ["9-Funk Saw Bass", "10-Cyclop", "7-LuSH-101"],
            "stage-drums": ["1-Group", "A-Percussion Hall"],
        },
    },
    # Bars 101 to 108: everything in the song at once.
    "boss": {
        "bar": 101,
        "layers": {
            "boss-full": [
                "1-Group",
                "6-Group",
                "9-Funk Saw Bass",
                "10-Cyclop",
                "11-LuSH-101",
                "12-Chorus & Strings Sweep Pad",
                "A-Percussion Hall",
                "B-Ample Space Delay",
            ],
        },
    },
}


def read_stem(folder, name):
    path = folder / f"subsystem {name}.wav"
    command = ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "2", "-ar", str(RATE), "-f", "f32le", "-"]
    raw = subprocess.run(command, capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)


def cut_loop(mix, bar):
    start = round((bar - 1) * BAR_SECONDS * RATE)
    length = round(BARS * BAR_SECONDS * RATE)
    join = round(JOIN_SECONDS * RATE)
    loop = mix[start : start + length].copy()
    turn = np.linspace(0, np.pi / 2, join)[:, None]
    loop[-join:] = loop[-join:] * np.cos(turn) + mix[start - join : start] * np.sin(turn)
    return loop


def loudness(samples):
    command = ["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-"]
    command += ["-af", "ebur128", "-f", "null", "-"]
    # Twice through, as the game loops it, so the meter's gate sees more than one pass.
    data = np.tile(samples, (2, 1)).astype(np.float32).tobytes()
    report = subprocess.run(command, input=data, capture_output=True, check=True).stderr.decode()
    return float(report.rsplit("I:", 1)[1].split("LUFS")[0])


def write_mp3(path, loop):
    pad = round(PAD_SECONDS * RATE)
    padded = np.concatenate([loop[-pad:], loop, loop[:pad]]).astype(np.float32)
    command = ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-"]
    command += ["-c:a", "libmp3lame", "-b:a", BITRATE, "-map_metadata", "-1", str(path)]
    subprocess.run(command, input=padded.tobytes(), check=True)


def main():
    folder = Path(sys.argv[1])
    out = Path(__file__).resolve().parent.parent / "src" / "music"
    out.mkdir(exist_ok=True)
    stems = {}
    for section, plan in SECTIONS.items():
        loops = {}
        for name, parts in plan["layers"].items():
            for part in parts:
                if part not in stems:
                    stems[part] = read_stem(folder, part)
            loops[name] = cut_loop(sum(stems[part] for part in parts), plan["bar"])
        together = sum(loops.values())
        gain = 10 ** ((LOUDNESS - loudness(together)) / 20)
        highest = max(np.abs(loop).max() for loop in loops.values()) * gain
        if highest > PEAK:
            gain *= PEAK / highest
        print(f"{section}: all layers at {loudness(together * gain):.1f} LUFS, gain {20 * np.log10(gain):+.1f} dB")
        for name, loop in loops.items():
            write_mp3(out / f"{name}.mp3", loop * gain)
            size = (out / f"{name}.mp3").stat().st_size
            print(f"  {name}: {loudness(loop * gain):.1f} LUFS, peak {np.abs(loop * gain).max():.2f}, {size // 1024} KB")


if __name__ == "__main__":
    main()
