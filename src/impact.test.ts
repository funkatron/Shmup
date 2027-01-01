import { afterEach, describe, expect, it, vi } from "vitest";
import { bombSamples, CombatAudio, cueSamples } from "./impact";
import { fighterHitClips } from "./sound-levels";

const rate = 48000;
/** A repeatable stand-in for Math.random. */
function seeded(seed = 1) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}
/** The highest RMS level over any stretch of `seconds`, stepped 10 ms at a time. */
function loudest(samples: Float32Array, seconds: number) {
  const length = Math.min(samples.length, Math.round(seconds * rate));
  let most = 0;
  for (let start = 0; start + length <= samples.length; start += rate / 100) {
    const stretch = samples.subarray(start, start + length);
    most = Math.max(most, Math.sqrt(stretch.reduce((sum, value) => sum + value * value, 0) / length));
  }
  return most;
}

const lostShipFiles = import.meta.glob<string>("./combat/ship-lost-*.wav", {
  eager: true,
  query: "?inline",
  import: "default",
});
/** The samples of a recorded sound given as a data address: 16-bit, after a 44-byte header. */
function recorded(address: string) {
  const bytes = Uint8Array.from(atob(address.split(",")[1]), (letter) => letter.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const samples = Array.from({ length: (bytes.length - 44) / 2 }, (_, i) => view.getInt16(44 + 2 * i, true) / 32768);
  return { samples, fileRate: view.getUint32(24, true) };
}
const level = (samples: number[]) => Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);

describe("the super bomb's sound", () => {
  const bomb = bombSamples(rate, seeded());

  it("nearly fills the range without passing it, and starts and ends in silence", () => {
    const peak = bomb.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
    expect(peak).toBeGreaterThanOrEqual(0.9);
    expect(peak).toBeLessThanOrEqual(0.9501);
    expect(Math.abs(bomb[0])).toBeLessThan(0.001);
    expect(Math.abs(bomb.at(-1)!)).toBeLessThan(0.001);
  });

  it("outlasts the light, and is at least twice as loud as losing a ship", () => {
    expect(bomb.length / rate).toBeCloseTo(2.2);
    expect(loudest(bomb, 0.3)).toBeGreaterThanOrEqual(2 * loudest(cueSamples(rate, "playerDown", seeded()), 0.3));
    expect(Object.keys(lostShipFiles)).toHaveLength(2);
    for (const address of Object.values(lostShipFiles)) {
      const { samples, fileRate } = recorded(address);
      const loud = Math.max(
        ...Array.from({ length: 10 }, (_, i) => level(samples.slice(i * 0.05 * fileRate, (i * 0.05 + 0.3) * fileRate))),
      );
      expect(loudest(bomb, 0.3)).toBeGreaterThanOrEqual(2 * fighterHitClips.playerDown.gain * loud);
    }
  });
});

describe("sound switched off", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("stays off on the next screen where nothing can be saved", () => {
    // The browser alone is faked: one that refuses storage, and a page with a sound button.
    const refuse = () => {
      throw new Error("storage refused");
    };
    vi.stubGlobal("location", { search: "" });
    vi.stubGlobal("window", {
      localStorage: { getItem: refuse, setItem: refuse },
      addEventListener: () => {},
      removeEventListener: () => {},
    });
    const button = { setAttribute: () => {} } as unknown as HTMLButtonElement;
    const audio = new CombatAudio();
    const leaveTitle = audio.attach(button);
    expect(audio.soundOn()).toBe(true);
    expect(audio.setSound(false)).toBe(false);
    leaveTitle();
    audio.attach(button);
    expect(audio.soundOn()).toBe(false);
  });
});
