"""Makes the cannon, hit and explosion sounds in src/combat. Needs numpy and scipy.

    python3 scripts/generate-combat-sounds.py

Edward chose them by ear on 2026-12-28 from three candidates: "number 2 for these smaller things that
get hit, and number 3 for the bigger things". For the cannon, "a combination of a 50 millimeter cannon and
add in some lasery sounds", he chose the version that is half of each. They are built as a film gunshot is: a crack, a crunch in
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


def finish(samples, drive, lift, near, far, keep=None):
    """Trims the very bottom, lifts the crunch and the crack, squashes it all together, and sets it
    in its space: `near` is the room around it, and `far` the canyon. A sound that repeats fast is cut
    down to `keep` seconds in between, so that each shot is clear of the last."""
    samples = filtered(normal(samples), 42, "highpass")
    middle = filtered(samples, [300, 1400], "bandpass", 1)
    top = filtered(samples, 1400, "highpass", 1)
    squashed = np.tanh(drive * normal(samples + 0.55 * lift * middle + 0.75 * lift * top)) / np.tanh(drive)
    close = normal(room(squashed, *near))
    if keep:
        t = np.arange(len(close)) / RATE
        close = (close * np.where(t < keep, 1, np.exp(-(t - keep) / 0.03)))[: int(0.21 * RATE)]
        close[-int(0.03 * RATE) :] *= np.linspace(1, 0, int(0.03 * RATE))
    whole = normal(canyon(close, *far))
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


def breech(t, pitch):
    """The gun's own action slamming shut, just after the shot."""
    late = t - 0.041
    after = late >= 0
    clack = filtered(noise(len(t)), [700, 3200], "bandpass") * after * envelope(np.maximum(late, 0), 0.0003, 0.004)
    ring = 0.5 * np.sin(2 * np.pi * 890 * pitch * late) * np.exp(-np.maximum(late, 0) / 0.005) * after
    return normal(clack + ring)


def zap(t, start, end, fall, decay):
    """The laser: two notes a hair apart, falling fast, with a rasp that clears as they fall."""
    phase = 2 * np.pi * np.cumsum(end + (start - end) * np.exp(-fall * t)) / RATE
    rasp = 1.6 * np.exp(-t / 0.02) * np.sin(1.5 * phase)
    notes = np.sin(phase + rasp) + 0.7 * np.sin(1.02 * phase + rasp) + 0.3 * np.sign(np.sin(phase))
    return normal(notes * envelope(t, 0.0008, decay))


def cannon():
    """Half 50 mm gun, half laser, and over before the next shot 125 ms later."""
    pitch, t = rng.uniform(0.96, 1.04), times(0.19)
    gun = 0.95 * crack(t, 6500, 0.006) + 0.95 * crunch(t, 190, 1300, 0.02) + 0.2 * breech(t, pitch)
    gun += 0.68 * thump(t, 250 * pitch, 74 * pitch, 55, 0.032, 3.2)
    laser = filtered(zap(t, 2300 * pitch, 150 * pitch, 44, 0.045), 4200, "lowpass")
    return finish(0.8 * gun + 0.85 * laser, 2.8, 2, (0.045, 0.2, 2800, 0.009), (0.5, 0.2, 0.5), keep=0.095)


def airframe(t, pitch):
    """The hull itself, long and low, right around the pilot."""
    notes = [(92, 1, 0.17), (151, 0.8, 0.13), (247, 0.65, 0.1), (383, 0.5, 0.07), (612, 0.35, 0.05), (1015, 0.2, 0.03)]
    ring = sum(a * np.sin(2 * np.pi * f * pitch * t + rng.uniform(0, 6)) * np.exp(-t / d) for f, a, d in notes)
    return normal(ring) * np.minimum(1, t / 0.0008)


def rattle(t, decay=0.11):
    """Loose metal shaking after the blow."""
    shake = np.clip(np.sin(2 * np.pi * 31 * rng.uniform(0.9, 1.1) * t), 0, 1) ** 3
    return normal(filtered(noise(len(t)), [420, 2600], "bandpass") * shake * envelope(t, 0.02, decay))


def sparks(t, decay):
    """The electrics shorting out."""
    arcs = filtered(noise(len(t)), [1700, 6500], "bandpass") * (rng.random(len(t)) < 0.045)
    return normal(arcs * envelope(t, 0.01, decay) * (0.4 + 0.6 * np.sign(np.sin(2 * np.pi * 60 * t))))


def warning(t, first, count):
    """Short beeps from the instruments."""
    beeps = np.zeros(len(t))
    for start in first + 0.075 * np.arange(count):
        late = t - start
        on = (late >= 0) & (late < 0.05)
        shape = envelope(np.maximum(late, 0), 0.002, 0.025) * np.clip((0.05 - late) / 0.006, 0, 1)
        beeps += on * shape * np.tanh(2 * np.sin(2 * np.pi * 930 * late))
    return filtered(beeps, 3200, "lowpass")


def hull_slam():
    """A hit on the fighter that costs nothing."""
    pitch, t = rng.uniform(0.95, 1.05), times(0.5)
    mixed = 0.9 * crack(t, 4200, 0.008) + 0.8 * crunch(t, 150, 1000, 0.035) + 0.7 * airframe(t, pitch)
    mixed += 0.6 * thump(t, 170 * pitch, 44 * pitch, 20, 0.11, 3.5) + 0.22 * rattle(t)
    return finish(mixed, 3.2, 2.6, (0.06, 0.22, 2200, 0.005), (0.6, 0.18, 0.5))


def ship_lost():
    """The same blow, longer and bigger, with the electrics going and the instruments warning."""
    pitch, t = rng.uniform(0.95, 1.05), times(1.1)
    mixed = 1.0 * crack(t, 5200, 0.012) + 0.9 * crunch(t, 120, 1000, 0.07) + 0.75 * airframe(t / 1.7, pitch)
    mixed += 0.75 * thump(t, 170 * pitch, 38 * pitch, 11, 0.24, 3.8) + 0.4 * sparks(t, 0.3)
    mixed += 0.2 * rattle(t, 0.26) + 0.3 * warning(t, 0.2, 4)
    return finish(mixed, 3, 2.4, (0.09, 0.3, 2400, 0.006), (1.0, 0.32, 0.9))


def blow(t, size):
    """The explosion's first moment: one heavy, dry blow, driven until its overtones reach a small speaker."""
    start, end, fall, decay, low = dict(
        small=(300, 105, 26, 0.07, 260), medium=(270, 88, 15, 0.13, 210), large=(250, 70, 7, 0.27, 170)
    )[size]
    pitch = rng.uniform(0.95, 1.05)
    mixed = 1.0 * thump(t, start * pitch, end * pitch, fall, decay, 9)
    return mixed + 0.6 * crack(t, 3000, 0.008) + 1.1 * crunch(t, low, 900, decay * 0.55)


def tear(t, reach):
    """A part of the hull giving way."""
    pitch = rng.uniform(0.85, 1.12)
    mixed = 0.8 * crack(t, 3800, 0.009) + 0.9 * crunch(t, 120, 1000, 0.055 * reach + 0.02)
    mixed += 0.7 * thump(t, 200 * pitch, 54 * pitch, 20 / reach, 0.1 * reach + 0.02, 4)
    return mixed + 0.35 * airframe(t / (1 + reach / 2), pitch) + 0.15 * rattle(t, 0.1 * reach)


def explosion(size):
    """Edward's pick of 2026-12-30, "combine A and C": the heavy blow of the first candidate, then the hull
    tearing itself apart as in the third, in more pieces the bigger the ship. No two versions tear in step."""
    tears = dict(
        small=[(0.08, 0.6)], medium=[(0.13, 0.75), (0.28, 0.55)], large=[(0.2, 0.65), (0.37, 0.75), (0.6, 0.95), (0.84, 0.5)]
    )[size]
    reach = dict(small=0.6, medium=1.0, large=1.7)[size]
    whole = np.zeros(int((tears[-1][0] + 0.5 * reach) * RATE))
    opening = blow(times(dict(small=0.32, medium=0.55, large=1.0)[size]), size)
    count = min(len(opening), len(whole))
    whole[:count] += 1.15 * opening[:count]
    for start, level in tears:
        first, part = int(start * rng.uniform(0.9, 1.1) * RATE), tear(times(0.45 * reach), reach)
        count = min(len(part), len(whole) - first)
        whole[first : first + count] += level * part[:count]
    far = dict(small=(0.65, 0.25, 0.7), medium=(0.9, 0.3, 0.75), large=(1.4, 0.38, 0.85))[size]
    return finish(whole, 3.4, 2.8, (0.07, 0.24, 2400, 0.007), far)


def save(path, samples):
    with wave.open(str(path), "wb") as file:
        file.setnchannels(1)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes(np.round(samples * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    folder = Path(__file__).resolve().parent.parent / "src" / "combat"
    folder.mkdir(exist_ok=True)
    # New sounds go at the end: the seed runs on from one to the next, so the ones before stay as they are.
    sounds = [
        ("hit-small", small_hit, VERSIONS),
        ("hit-large", large_hit, VERSIONS),
        ("cannon", cannon, 6),
        ("hull-slam", hull_slam, 3),
        ("ship-lost", ship_lost, 2),
        ("explosion-small", lambda: explosion("small"), VERSIONS),
        ("explosion-medium", lambda: explosion("medium"), 3),
        ("explosion-large", lambda: explosion("large"), 3),
    ]
    for name, make, versions in sounds:
        for version in range(1, versions + 1):
            save(folder / f"{name}-{version}.wav", make())
