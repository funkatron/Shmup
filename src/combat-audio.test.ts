import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { combatClipUrls, CombatClips, combatSounds, hitSizeOf } from "./combat-clips";
import { cannonRules } from "./cannon-fire";
import { CombatAudio } from "./impact";
import { musicRules, musicUrls } from "./music-score";
import { applyOptions, defaultOptions } from "./options";
import { cannonClip, applySoundValues, enemyHitSound } from "./sound-levels";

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
  stop() {}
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
  applySoundValues(recorded);
  vi.unstubAllGlobals();
});

// The tests set the shares themselves, from the recorded levels.
const recorded = { enemyFire: 100, fighterHit: 100, enemyHit: 100, explosion: 100, music: 100 };
applySoundValues(recorded);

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

const enemyHitSizes = ["small", "large"] as const;

/** Audio whose recorded sounds have loaded. */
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

describe("a shot landing", () => {
  it("has several versions of every recorded sound", () => {
    for (const sound of combatSounds) {
      expect(combatClipUrls[sound].length).toBeGreaterThanOrEqual(2);
      for (const url of combatClipUrls[sound]) expect(url).toContain(`${sound}-`);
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
        expect(combatClipUrls[`hit-${size}`]).toContain(url);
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
    applySoundValues({ ...recorded, enemyHit: 50 });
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
    expect(combatClipUrls["hit-large"]).toContain(sounded(() => audio.enemyHit("large")).buffer!.url);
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
    const clips = new CombatClips(new FakeContext() as unknown as BaseAudioContext, load);
    await clips.preload();
    expect(clips.next("hit-small")).toBeUndefined();
    expect(warn).toHaveBeenCalled();
    online = true;
    await clips.preload();
    expect(clips.next("hit-small")).toBeDefined();
    warn.mockRestore();
  });
});

describe("hits under steady cannon fire", () => {
  it("sounds once for every shot that lands, however many bolts it has", async () => {
    const audio = await startWithClips();
    const shots = 16;
    let heard = 0;
    for (let shot = 0; shot < shots; shot++) {
      now = 10 + shot / cannonRules.shotsPerSecond;
      const before = played.length;
      for (let bolt = 0; bolt < 3; bolt++) audio.enemyHit("large");
      heard += played.length - before;
    }
    expect(heard).toBe(shots);
  });
});

describe("the recorded explosions", () => {
  it("sound for the size of the ship, a bigger one plainly louder, and follow their slider", async () => {
    const audio = await startWithClips();
    const sounds = (["scout", "raider", "carrier"] as const).map((hull) => sounded(() => audio.explosion(hull)));
    (["small", "medium", "large"] as const).forEach((size, i) =>
      expect(combatClipUrls[`explosion-${size}`]).toContain(sounds[i].buffer!.url),
    );
    const levels = sounds.map((sound) => sound.levelAt(now));
    expect(levels[1]).toBeGreaterThan(levels[0] * 1.3);
    expect(levels[2]).toBeGreaterThan(levels[1] * 1.2);
    applySoundValues({ ...recorded, explosion: 50 });
    expect(sounded(() => audio.explosion("carrier")).levelAt(now)).toBeCloseTo(levels[2] / 2);
  });

  it("may be asked for by size, as for a Warden, which leaves a raider's pieces", async () => {
    const audio = await startWithClips();
    expect(combatClipUrls["explosion-large"]).toContain(sounded(() => audio.explosion("raider", "large")).buffer!.url);
  });
});

describe("the recorded cannon and hits on the fighter", () => {
  it("plays them once loaded, each from its own files", async () => {
    const audio = await startWithClips();
    expect(combatClipUrls.cannon).toContain(sounded(() => audio.projectile("bolt")).buffer!.url);
    expect(combatClipUrls["hull-slam"]).toContain(sounded(() => audio.cue("playerHit")).buffer!.url);
    expect(combatClipUrls["ship-lost"]).toContain(sounded(() => audio.cue("playerDown")).buffer!.url);
  });

  it("gives only the cannon the cannon's files, at its own level", async () => {
    const audio = await startWithClips();
    expect(sounded(() => audio.projectile("bolt")).levelAt(now)).toBeCloseTo(cannonClip.gain);
    expect(cannonClip.gain).toBeLessThan(0.2);
    for (const other of ["missiles", "incoming"] as const) {
      expect(combatClipUrls.cannon).not.toContain(sounded(() => audio.projectile(other)).buffer!.url);
    }
  });

  it("never fires the same version of the cannon twice running", async () => {
    const audio = await startWithClips();
    const shots = Array.from({ length: 40 }, () => sounded(() => audio.projectile("bolt")).buffer!.url);
    for (let i = 1; i < shots.length; i++) expect(shots[i]).not.toBe(shots[i - 1]);
  });

  it("drops the cannon under both hits, which follow their slider", async () => {
    const audio = await startWithClips();
    for (const cue of ["playerHit", "playerDown"] as const) {
      now += 5;
      const cannon = sounded(() => audio.projectile("bolt"));
      const before = cannon.levelAt(now);
      const full = sounded(() => audio.cue(cue)).levelAt(now);
      expect(cannon.levelAt(now + 0.1)).toBeCloseTo(before * 0.35);
      applySoundValues({ ...recorded, fighterHit: 50 });
      expect(sounded(() => audio.cue(cue)).levelAt(now)).toBeCloseTo(full / 2);
      applySoundValues(recorded);
    }
  });

  it("still sounds the cannon and the hits before their files load", () => {
    const audio = startAudio();
    for (const play of [() => audio.projectile("bolt"), () => audio.cue("playerHit"), () => audio.cue("playerDown")]) {
      expect(sounded(play).buffer!.samples!.length).toBeGreaterThan(0);
    }
  });
});

describe("sound the browser is holding back", () => {
  it("is locked until the browser lets it run, and not while it is switched off", () => {
    vi.stubGlobal(
      "AudioContext",
      class extends FakeContext {
        state = "suspended";
        resume() {
          return Promise.resolve();
        }
      },
    );
    const button = { setAttribute: () => {} } as unknown as HTMLButtonElement;
    const held = new CombatAudio();
    held.attach(button);
    expect(held.locked()).toBe(true);
    // Off is the player's choice, so nothing asks for a tap.
    vi.stubGlobal("window", { ...window, localStorage: { getItem: () => "true" } });
    held.attach(button);
    expect(held.locked()).toBe(false);
  });

  it("is not locked once it runs", () => {
    expect(startAudio().locked()).toBe(false);
  });
});

describe("the music among the other sounds", () => {
  /** Sound on with the music's loops loaded, and the first district's playing. */
  async function withMusic() {
    vi.stubGlobal("fetch", (url: string) => Promise.resolve({ ok: true, arrayBuffer: () => ({ url }) }));
    const audio = startAudio();
    await vi.waitFor(() => {
      audio.music("port");
      expect(played.some((node) => node.buffer?.url === musicUrls.port)).toBe(true);
    });
    return { audio, base: played.find((node) => node.buffer?.url === musicUrls.port)! };
  }

  it("plays at its own level, which the Music slider scales", async () => {
    const { audio, base } = await withMusic();
    expect(base.levelAt(0)).toBeCloseTo(musicRules.gain);
    applySoundValues({ ...recorded, music: 50 });
    audio.music("port");
    expect(base.levelAt(0)).toBeCloseTo(musicRules.gain / 2);
  });

  it("dips under a hit on the fighter and comes back", async () => {
    const { audio, base } = await withMusic();
    audio.cue("playerHit");
    expect(base.levelAt(0.1)).toBeCloseTo(musicRules.gain * musicRules.hitDuck.level);
    expect(base.levelAt(2)).toBeCloseTo(musicRules.gain);
  });

  it("goes quieter while the flight is paused, and comes back, however often it is told", async () => {
    const { audio, base } = await withMusic();
    audio.quietMusic(false);
    audio.quietMusic(true);
    now = 1;
    audio.quietMusic(true);
    const paused = base.levelAt(now);
    expect(paused).toBeGreaterThan(0);
    expect(paused).toBeLessThan(musicRules.gain / 2);
    // Over a moment and not at once, which would click.
    audio.quietMusic(false);
    expect(base.levelAt(now)).toBeCloseTo(paused);
    now = 1.01;
    audio.quietMusic(false);
    expect(base.levelAt(2)).toBeCloseTo(musicRules.gain);
  });

  it("drops under the super bomb with everything else", async () => {
    const { audio, base } = await withMusic();
    audio.bomb();
    expect(base.levelAt(0.5)).toBeLessThan(musicRules.gain / 2);
    expect(base.levelAt(5)).toBeCloseTo(musicRules.gain);
  });

  it("keeps its level when Effects is turned down, and every other sound drops with it", async () => {
    const { audio, base } = await withMusic();
    const plays = [
      () => audio.projectile("bolt"),
      () => audio.projectile("incoming"),
      () => audio.cue("pickup"),
      () => audio.cue("playerHit"),
      () => audio.voice("lock"),
      () => audio.explosion("raider"),
      () => audio.bomb(),
    ];
    const levels = () =>
      plays.map((play) => {
        // Long enough for the super bomb's drop to have passed.
        now += 10;
        return sounded(play).levelAt(now);
      });
    const full = levels();
    applyOptions({ ...defaultOptions, effects: 50 });
    audio.levels();
    levels().forEach((level, i) => expect(level).toBeCloseTo(full[i] / 2));
    now += 10;
    expect(base.levelAt(now)).toBeCloseTo(musicRules.gain);
  });

  it("follows the Music option without changing the other sounds", async () => {
    const { audio, base } = await withMusic();
    const cannon = sounded(() => audio.projectile("bolt"));
    const before = cannon.levelAt(0);
    applyOptions({ ...defaultOptions, music: 50 });
    audio.levels();
    expect(base.levelAt(0)).toBeCloseTo(musicRules.gain / 2);
    expect(cannon.levelAt(0)).toBeCloseTo(before);
  });
});
