"""Makes the sounds of a shot landing in src/combat. Needs numpy and scipy.

    python3 scripts/generate-combat-sounds.py

Edward chose them by ear on 2026-12-28 from three candidates: "number 2 for these smaller things that
get hit, and number 3 for the bigger things". They are built as a film gunshot is: a crack, a crunch in
the middle and a low thump, squashed hard together, then set in the same echoing canyon as the explosions. The seed is fixed, so a run gives the
same files again. Every file peaks at the same level; src/sound-levels.ts sets how loud each is played.
"""
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

RATE = 32000
VERSIONS = 4
PEAK = 0.97
# A sound ends once what is left of it is this far below its peak.
SILENCE = 10 ** (-44 / 20)
rng = np.random.default_rng(28)


def times(seconds):
    return np.arange(int(seconds * RATE)) / RATE


def filtered(samples, cutoff, kind, order=2):
    return sosfilt(butter(order, cutoff, kind, fs=RATE, output="sos"), samples)


def noise(count):
    return rng.uniform(-1, 1, count)


def normal(samples):
    return samples / np.max(np.abs(samples))


def envelope(t, attack, decay):
    return np.minimum(1, t / attack) * np.exp(-t / decay)


def crack(t, cutoff, decay):
    """The snap at the front: broad noise, gone in milliseconds."""
    low = filtered(noise(len(t)), cutoff, "lowpass") * envelope(t, 0.00015, decay)
    high = filtered(noise(len(t)), 1500, "highpass") * envelope(t, 0.0001, decay * 0.45)
    return normal(low + 0.6 * high)


def crunch(t, low, high, decay):
    return normal(filtered(noise(len(t)), [low, high], "bandpass") * envelope(t, 0.0008, decay))


def thump(t, start, end, fall, decay, drive=3):
    """The punch: a low note that falls fast, driven until its overtones reach a small speaker."""
    phase = 2 * np.pi * np.cumsum(end + (start - end) * np.exp(-fall * t)) / RATE + 0.9
    return np.tanh(drive * np.sin(phase) * envelope(t, 0.0006, decay)) / np.tanh(drive)


def plate(t, pitch):
    """Dull metal: notes that share no common pitch, each dying quickly."""
    notes = [(148, 1, 0.05), (233, 0.9, 0.04), (391, 0.7, 0.03), (577, 0.55, 0.022)]
    notes += [(934, 0.45, 0.015), (1490, 0.3, 0.010), (2270, 0.18, 0.006)]
    ring = sum(a * np.sin(2 * np.pi * f * pitch * t + rng.uniform(0, 6)) * np.exp(-t / d) for f, a, d in notes)
    return normal(ring) * np.minimum(1, t / 0.0006)


def debris(t):
    falling = noise(len(t)) * (rng.random(len(t)) < 0.006 * np.exp(-t / 0.1))
    return filtered(normal(np.convolve(falling, np.exp(-np.arange(200) / 35), "same")), [500, 4000], "bandpass")


def room(samples, decay, mix, cutoff, delay):
    t = times(decay * 3)
    echo = filtered(filtered(noise(len(t)), cutoff, "lowpass") * np.exp(-t / decay), 90, "highpass")
    echo /= np.sqrt(np.sum(echo**2))
    wet = fftconvolve(np.concatenate([np.zeros(int(delay * RATE)), samples]), echo)
    wet *= mix
    wet[: len(samples)] += samples
    return wet


def canyon(samples, decay, tail, echoes):
    """The explosions' own space, so that everything seems to happen in one canyon: a dark, dense tail, and
    two soft echoes at the same 145 and 325 ms (reverberate and addEcho in src/impact.ts, at half speed).
    `tail` and `echoes` set how much of each. A sound that repeats fast gets less than an explosion does."""
    late = 0.036
    whole = np.zeros(len(samples) + int((late + decay) * RATE))
    whole[: len(samples)] = samples
    energy = np.zeros(len(whole))
    start = int(late * RATE)
    level, attack, release = 0.0, 1 - np.exp(-1 / (0.03 * RATE)), np.exp(-np.log(1e6) / (decay * RATE))
    for i in range(start, len(whole)):
        power = samples[i - start] ** 2 if i - start < len(samples) else 0
        level = level + attack * (power - level) if power > level else level * release
        energy[i] = level
    rumble = filtered(filtered(noise(len(whole)), 520, "lowpass", 1), 95, "highpass", 1)
    whole += tail * np.sqrt(energy) * rumble / np.sqrt(np.mean(rumble**2))
    dark = echoes * filtered(samples, 600, "lowpass", 1)
    for delay, share in ((0.145, 0.24), (0.325, 0.1)):
        first = int(delay * RATE)
        count = min(len(dark), len(whole) - first)
        whole[first : first + count] += share * dark[:count]
    return whole


def finish(samples, drive, lift, near, far):
    """Trims the very bottom, lifts the crunch and the crack, squashes it all together, and sets it
    in its space: `near` is the room around it, and `far` the canyon."""
    samples = filtered(normal(samples), 42, "highpass")
    middle = filtered(samples, [300, 1400], "bandpass", 1)
    top = filtered(samples, 1400, "highpass", 1)
    squashed = np.tanh(drive * normal(samples + 0.55 * lift * middle + 0.75 * lift * top)) / np.tanh(drive)
    whole = normal(canyon(room(squashed, *near), *far))
    whole = whole[: np.flatnonzero(np.abs(whole) > SILENCE)[-1] + 1]
    fade = min(len(whole), int(0.05 * RATE))
    whole[-fade:] *= np.linspace(1, 0, fade)
    return PEAK * normal(whole)


def small_hit():
    """A round slamming into plate."""
    pitch, t = rng.uniform(0.92, 1.08), times(0.26)
    mixed = 0.85 * crack(t, 5200, 0.006) + 0.9 * crunch(t, 220, 1400, 0.024) + 0.6 * plate(t, pitch)
    return finish(mixed + 0.45 * thump(t, 240 * pitch, 62 * pitch, 42, 0.055), 3.2, 3.2, (0.055, 0.26, 3000, 0.008), (0.6, 0.3, 0.8))


def large_hit():
    """A shell going off against a big hull."""
    pitch, t = rng.uniform(0.92, 1.08), times(0.36)
    mixed = 0.8 * crack(t, 3200, 0.009) + 1.05 * crunch(t, 110, 900, 0.055) + 0.22 * debris(t)
    return finish(mixed + 0.6 * thump(t, 190 * pitch, 46 * pitch, 26, 0.095, 3.5), 3, 2.8, (0.1, 0.36, 3000, 0.008), (0.95, 0.4, 1))


def save(path, samples):
    with wave.open(str(path), "wb") as file:
        file.setnchannels(1)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes(np.round(samples * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    folder = Path(__file__).resolve().parent.parent / "src" / "combat"
    folder.mkdir(exist_ok=True)
    for name, make in {"hit-small": small_hit, "hit-large": large_hit}.items():
        for version in range(1, VERSIONS + 1):
            save(folder / f"{name}-{version}.wav", make())
