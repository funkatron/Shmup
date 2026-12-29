import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enemyHitSizes, HitClips, hitClipUrls, hitSizeOf } from "./combat-clips";
import { CombatAudio } from "./impact";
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
  buffer?: { samples?: Float32Array; url?: string };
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
  /** A clip that remembers the address it was loaded from. */
  decodeAudioData(data: { url: string }) {
    return Promise.resolve({ url: data.url });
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
  });
});

describe("a shot landing", () => {
  /** Audio whose hit sounds have loaded. */
  async function startWithClips() {
    vi.stubGlobal("fetch", (url: string) =>
      Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve({ url: String(url) }) }),
    );
    const audio = startAudio();
    await vi.waitFor(() => {
      now += 1;
      for (const size of enemyHitSizes) {
        const before = played.length;
        audio.enemyHit(size);
        expect(played.length).toBe(before + 1);
      }
    });
    now += 1;
    return audio;
  }

  it("has several versions of each size", () => {
    for (const size of enemyHitSizes) {
      expect(hitClipUrls[size].length).toBeGreaterThanOrEqual(3);
      for (const url of hitClipUrls[size]) expect(url).toContain(`hit-${size}-`);
    }
  });

  it("counts raiders as small, and carriers, frigates and Wardens as large", () => {
    expect(hitSizeOf("raider")).toBe("small");
    for (const hull of ["carrier", "frigate", "warden", "warden-cracked", "super-warden"]) {
      expect(hitSizeOf(hull)).toBe("large");
    }
  });

  it("plays a sound made for the size of the enemy, never the same one twice running", async () => {
    const audio = await startWithClips();
    for (const size of enemyHitSizes) {
      let last: string | undefined;
      for (let i = 0; i < 30; i++) {
        now += 1;
        const url = sounded(() => audio.enemyHit(size)).buffer!.url!;
        expect(hitClipUrls[size]).toContain(url);
        expect(url).not.toBe(last);
        last = url;
      }
    }
  });

  it("is louder on a big enemy, and follows its slider", async () => {
    const audio = await startWithClips();
    const small = sounded(() => audio.enemyHit("small")).levelAt(now);
    const large = sounded(() => audio.enemyHit("large")).levelAt(now);
    expect(large).toBeGreaterThan(small);
    now += 1;
    applySoundValues({ ...defaultSoundValues(), enemyHit: 50 });
    expect(sounded(() => audio.enemyHit("small")).levelAt(now)).toBeCloseTo(small / 2);
  });

  it("keeps to its pace however many shots land, and a small enemy does not silence a big one", async () => {
    const audio = await startWithClips();
    const start = now;
    const before = played.length;
    for (let i = 0; i < 100; i++) {
      now = start + i / 100;
      audio.enemyHit("small");
    }
    const hits = played.length - before;
    expect(hits).toBeGreaterThanOrEqual(5);
    expect(hits).toBeLessThanOrEqual(Math.ceil(1 / enemyHitSound.everySeconds));
    now += 1;
    audio.enemyHit("small");
    expect(hitClipUrls.large).toContain(sounded(() => audio.enemyHit("large")).buffer!.url);
  });

  it("drops with the weapons under a hit on the fighter", async () => {
    const audio = await startWithClips();
    const hit = sounded(() => audio.enemyHit("small"));
    const before = hit.levelAt(now);
    audio.cue("playerHit");
    expect(hit.levelAt(now + 0.1)).toBeCloseTo(before * 0.35);
  });

  it("stays silent until its sounds load, and tries a failed one again", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    let online = false;
    const load = (url: string) =>
      online ? Promise.resolve({ url } as unknown as ArrayBuffer) : Promise.reject(new Error("offline"));
    const clips = new HitClips(new FakeContext() as unknown as BaseAudioContext, load);
    await clips.preload();
    expect(clips.next("small")).toBeUndefined();
    expect(warn).toHaveBeenCalled();
    online = true;
    await clips.preload();
    expect(clips.next("small")).toBeDefined();
    warn.mockRestore();
  });
});
