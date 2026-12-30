"""Three candidates for weightier explosions (issue #199), beside the ones in the game, for Edward to compare.

    python3 agents/sound-candidates/explosions.py OUT_FOLDER [FOLDER_WITH_TODAY]

They use the parts of scripts/generate-combat-sounds.py, so they sit in the same canyon as the hits. Each comes
in three sizes, as the game's do: small (scouts), medium (raiders and the like) and large (carriers and up).
"""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
from importlib import import_module

g = import_module("generate-combat-sounds")
RATE = g.RATE
SIZES = ("small", "medium", "large")
# How loud each size plays, so that a big one is plainly bigger. The game has no difference today.
LEVELS = dict(small=0.55, medium=0.85, large=1.3)


def at(whole, part, start, level=1.0):
    first = int(start * RATE)
    count = min(len(part), len(whole) - first)
    whole[first : first + count] += level * part[:count]


def thud(size):
    """One heavy, dry blow: the low note is driven until its overtones reach a small speaker."""
    long, start, end, fall, decay, low = dict(
        small=(0.32, 300, 105, 26, 0.07, 260), medium=(0.55, 270, 88, 15, 0.13, 210), large=(1.0, 250, 70, 7, 0.27, 170)
    )[size]
    pitch, t = g.rng.uniform(0.95, 1.05), g.times(long)
    mixed = 1.0 * g.thump(t, start * pitch, end * pitch, fall, decay, 9)
    mixed += 0.6 * g.crack(t, 3000, 0.008) + 1.1 * g.crunch(t, low, 900, decay * 0.55)
    tail = dict(small=(0.6, 0.2, 0.6), medium=(0.8, 0.25, 0.7), large=(1.2, 0.3, 0.8))[size]
    return g.finish(mixed, 4, 3.4, (0.06, 0.2, 2200, 0.006), tail)


def blast(size):
    """A film explosion: a crack, a wide burning body that rolls away, and debris."""
    long, body, start, end = dict(
        small=(0.4, 0.075, 210, 66), medium=(0.8, 0.16, 180, 52), large=(1.6, 0.36, 150, 40)
    )[size]
    pitch, t = g.rng.uniform(0.95, 1.05), g.times(long)
    roll = 1 + 0.45 * np.sin(2 * np.pi * 11 * t + 1) * np.minimum(1, t / 0.12)
    mixed = 0.9 * g.crack(t, 4800, 0.012) + 1.1 * g.crunch(t, 100, 1100, body) * roll + 0.35 * g.debris(t)
    mixed += 0.75 * g.thump(t, start * pitch, end * pitch, 14, body * 0.9, 4)
    tail = dict(small=(0.8, 0.35, 1), medium=(1.1, 0.45, 1), large=(1.8, 0.55, 1.1))[size]
    return g.finish(mixed, 3, 2.4, (0.1, 0.34, 2600, 0.008), tail)


def breakup(size):
    """A blow, then the hull tearing itself apart in more blows: the bigger the ship, the more of them."""
    blows = dict(
        small=[(0, 1), (0.07, 0.55)],
        medium=[(0, 1), (0.11, 0.7), (0.25, 0.55)],
        large=[(0, 0.8), (0.16, 0.6), (0.31, 0.7), (0.52, 1.0), (0.74, 0.5)],
    )[size]
    reach = dict(small=0.6, medium=1.0, large=1.7)[size]
    whole = np.zeros(int((blows[-1][0] + 0.5 * reach) * RATE))
    for start, level in blows:
        pitch, t = g.rng.uniform(0.85, 1.12), g.times(0.45 * reach)
        blow = 0.8 * g.crack(t, 3800, 0.009) + 0.9 * g.crunch(t, 120, 1000, 0.055 * reach + 0.02)
        blow += 0.7 * g.thump(t, 200 * pitch, 54 * pitch, 20 / reach, 0.1 * reach + 0.02, 4)
        blow += 0.35 * g.airframe(t / (1 + reach / 2), pitch) + 0.15 * g.rattle(t, 0.1 * reach)
        at(whole, blow, start, level)
    tail = dict(small=(0.7, 0.3, 0.8), medium=(1.0, 0.35, 0.8), large=(1.6, 0.45, 0.9))[size]
    return g.finish(whole, 2.8, 2.2, (0.08, 0.28, 2600, 0.008), tail)


def loudness(samples):
    """The loudest 0.2 s, in dB."""
    span = min(len(samples), int(0.2 * RATE))
    power = np.convolve(samples**2, np.ones(span) / span, "valid")
    return 10 * np.log10(np.max(power) + 1e-12)


def report(name, sounds):
    for size, one in sounds.items():
        small = g.filtered(one, 220, "highpass", 4)
        print(f"{name:8} {size:6} {len(one) / RATE:4.1f} s  {loudness(one):6.1f} dB, on a small speaker {loudness(small):6.1f}")


def battle(sounds):
    """The sizes as they come in a fight: small ones close together over the cannon, then a large one."""
    whole = np.zeros(int(8.5 * RATE))
    cannon = [g.cannon() for _ in range(3)]
    for n, start in enumerate(np.arange(0.2, 5.4, 0.125)):
        at(whole, cannon[n % 3], start, 0.2)
    for start, size in ((0.8, "small"), (1.15, "small"), (1.4, "small"), (2.2, "medium"), (2.9, "small"), (3.2, "small"), (4.2, "medium"), (5.4, "large")):
        at(whole, sounds[size], start, 0.75)
    return whole


if __name__ == "__main__":
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    sets = {}
    if len(sys.argv) > 2:
        names = dict(small="scout", medium="raider", large="carrier")
        sets["today"] = {s: np.fromfile(f"{sys.argv[2]}/today-{n}.f32", "<f4").astype(float) for s, n in names.items()}
    for name, make in (("thud", thud), ("blast", blast), ("breakup", breakup)):
        sets[name] = {size: LEVELS[size] * make(size) for size in SIZES}
    for name, sounds in sets.items():
        report(name, sounds)
        for clip, samples in (*sounds.items(), ("battle", battle(sounds))):
            # A soft limit, as the game's own mix has.
            g.save(out / f"{name}-{clip}.wav", np.tanh(samples) * 0.97)
