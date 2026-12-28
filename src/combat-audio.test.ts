import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CombatAudio, enemyHitSamples } from "./impact";
import { applySoundValues, defaultSoundValues, enemyHitSound } from "./sound-levels";

// A stand-in for the browser's audio graph that can say how loud each sound comes out, and when.
type ParamPoint = { at: number; value: number; ramp: boolean };
class FakeParam {
  private points: ParamPoint[] = [];
  private base = 1;
  constructor(private clock: () => number) {}
  get value() {
    return this.at(this.clock());
  }
  set value(value: number) {
    this.base = value;
  }
  /** Kept in time order whatever order they are asked for in, as the browser does. */
  private schedule(point: ParamPoint) {
    this.points = [...this.points, point].sort((a, b) => a.at - b.at);
  }
  cancelScheduledValues(from: number) {
    this.points = this.points.filter((point) => point.at < from);
  }
  setValueAtTime(value: number, at: number) {
    this.schedule({ at, value, ramp: false });
  }
  linearRampToValueAtTime(value: number, at: number) {
    this.schedule({ at, value, ramp: true });
  }
  at(time: number) {
    let last = { at: 0, value: this.base };
    for (const point of this.points) {
      if (point.at > time) {
        if (!point.ramp) return last.value;
        return last.value + ((point.value - last.value) * (time - last.at)) / (point.at - last.at);
      }
      last = point;
    }
    return last.value;
  }
}
class FakeNode {
  next?: FakeNode;
  gain?: FakeParam;
  buffer?: { samples: Float32Array };
  playbackRate = { value: 1 };
  connect(node: FakeNode) {
    this.next = node;
    return node;
  }
  disconnect() {}
  start() {}
  /** How much louder or quieter than its own samples this sound comes out at `time`. */
  levelAt(time: number): number {
    return (this.gain?.at(time) ?? 1) * (this.next?.levelAt(time) ?? 1);
  }
}

let played: FakeNode[] = [];
let now = 0;
class FakeContext {
  sampleRate = 8000;
  state = "running";
  destination = new FakeNode();
  get currentTime() {
    return now;
  }
  createGain() {
    const node = new FakeNode();
    node.gain = new FakeParam(() => now);
    return node;
  }
  createBuffer(_channels: number, length: number) {
    const samples = new Float32Array(length);
    return {
      samples,
      length,
      getChannelData: () => samples,
      copyToChannel: (from: Float32Array) => samples.set(from),
    };
  }
  createBufferSource() {
    const node = new FakeNode();
    played.push(node);
    return node;
  }
}

function startAudio() {
  const audio = new CombatAudio();
  audio.attach({ setAttribute: () => {} } as unknown as HTMLButtonElement);
  return audio;
}
/** Plays one sound and returns it. */
function sounded(play: () => void) {
  play();
  return played.at(-1)!;
}

beforeEach(() => {
  played = [];
  now = 0;
  vi.stubGlobal("location", { search: "" });
  vi.stubGlobal("window", { addEventListener: () => {}, removeEventListener: () => {} });
  vi.stubGlobal("AudioContext", FakeContext);
  vi.stubGlobal("fetch", () => Promise.reject(new Error("no clips in this test")));
});
afterEach(() => {
  applySoundValues(defaultSoundValues());
  vi.unstubAllGlobals();
});

describe("the sounds that warn of danger", () => {
  it("plays enemy fire and a hit on the fighter louder than their recorded level, and the cannon at its own", () => {
    const audio = startAudio();
    expect(sounded(() => audio.projectile("bolt")).levelAt(0)).toBeCloseTo(1);
    expect(sounded(() => audio.projectile("incoming")).levelAt(0)).toBeCloseTo(2);
    expect(sounded(() => audio.cue("playerHit")).levelAt(0)).toBeCloseTo(2);
  });

  it.each(["playerHit", "playerDown", "shield"] as const)("drops the weapons and explosions under %s", (cue) => {
    const audio = startAudio();
    const cannon = sounded(() => audio.projectile("bolt"));
    const explosion = sounded(() => audio.explosion("raider"));
    const enemyFire = sounded(() => audio.projectile("incoming"));
    const before = enemyFire.levelAt(0);
    const hit = sounded(() => audio.cue(cue));
    expect(cannon.levelAt(0.1)).toBeLessThan(0.4);
    expect(explosion.levelAt(0.1)).toBeLessThan(0.4);
    expect(enemyFire.levelAt(0.1)).toBeCloseTo(before);
    expect(hit.levelAt(0.1)).toBeCloseTo(hit.levelAt(0));
    expect(cannon.levelAt(1)).toBeCloseTo(1);
  });

  it("leaves the weapons alone under a sound that is not a hit", () => {
    const audio = startAudio();
    const cannon = sounded(() => audio.projectile("bolt"));
    audio.cue("pickup");
    expect(cannon.levelAt(0.1)).toBeCloseTo(1);
  });

  it("starts a second drop from where the first had got to", () => {
    const audio = startAudio();
    const cannon = sounded(() => audio.projectile("bolt"));
    audio.cue("playerHit");
    now = 0.235;
    const rising = cannon.levelAt(now);
    audio.cue("playerHit");
    expect(rising).toBeGreaterThan(0.4);
    expect(cannon.levelAt(now)).toBeCloseTo(rising);
    // The first drop's return must not cut the second one short.
    expect(cannon.levelAt(0.37)).toBeCloseTo(0.35);
  });

  it("drops everything else under the super bomb, these included", () => {
    const audio = startAudio();
    const explosion = sounded(() => audio.explosion("raider"));
    const enemyFire = sounded(() => audio.projectile("incoming"));
    const before = enemyFire.levelAt(0);
    const bomb = sounded(() => audio.bomb());
    expect(enemyFire.levelAt(0.5)).toBeCloseTo(before * 0.2);
    expect(explosion.levelAt(0.5)).toBeCloseTo(0.2);
    expect(bomb.levelAt(0.5)).toBeCloseTo(1);
  });

  it("goes silent when the sound button is pressed", () => {
    const button = { setAttribute: () => {} } as unknown as HTMLButtonElement;
    const audio = new CombatAudio();
    audio.attach(button);
    const playing = [
      sounded(() => audio.projectile("bolt")),
      sounded(() => audio.cue("playerHit")),
      sounded(() => audio.bomb()),
    ];
    button.onclick!({} as PointerEvent);
    expect(playing.map((sound) => sound.levelAt(0.5))).toEqual([0, 0, 0]);
  });

  it("follows the sliders, down to silence", () => {
    const audio = startAudio();
    applySoundValues({ enemyFire: 150, fighterHit: 0, enemyHit: 50 });
    expect(sounded(() => audio.projectile("incoming")).levelAt(0)).toBeCloseTo(3);
    expect(sounded(() => audio.cue("playerHit")).levelAt(0)).toBe(0);
    expect(sounded(() => audio.enemyHit()).levelAt(0)).toBeCloseTo(0.5);
  });
});

describe("the thud of a shot landing", () => {
  const rate = 48000;
  const samples = enemyHitSamples(rate, () => 0.5);
  /** How strongly `frequency` sounds in the thud. */
  const strength = (frequency: number) => {
    let sine = 0;
    let cosine = 0;
    samples.forEach((value, i) => {
      sine += value * Math.sin((2 * Math.PI * frequency * i) / rate);
      cosine += value * Math.cos((2 * Math.PI * frequency * i) / rate);
    });
    return Math.hypot(sine, cosine);
  };

  it("is strongest between 700 and 800 Hz, and over in under a tenth of a second", () => {
    const frequencies = Array.from({ length: 78 }, (_, i) => 150 + i * 50);
    const strongest = frequencies.reduce((a, b) => (strength(b) > strength(a) ? b : a));
    expect(strongest).toBeGreaterThanOrEqual(700);
    expect(strongest).toBeLessThanOrEqual(800);
    expect(samples.length / rate).toBeLessThan(0.1);
  });

  it("keeps to its pace however many shots land", () => {
    const audio = startAudio();
    const before = played.length;
    for (let i = 0; i < 100; i++) {
      now = i / 100;
      audio.enemyHit();
    }
    const thuds = played.length - before;
    expect(thuds).toBeGreaterThanOrEqual(5);
    expect(thuds).toBeLessThanOrEqual(Math.ceil(1 / enemyHitSound.everySeconds));
  });

  it("drops with the weapons under a hit on the fighter", () => {
    const audio = startAudio();
    const thud = sounded(() => audio.enemyHit());
    audio.cue("playerHit");
    expect(thud.levelAt(0.1)).toBeCloseTo(0.35);
  });
});
