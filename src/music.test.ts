import { describe, expect, it } from "vitest";
import { MusicPlayer } from "./music";
import {
  barSeconds,
  loopPadSeconds,
  loopSeconds,
  musicLayers,
  musicMoodOf,
  musicRules,
  musicUrls,
  nextBarAt,
  type MusicLayer,
} from "./music-score";

// A stand-in for the browser's audio graph that records when each loop starts and stops, and how loud it is when.
type Point = { at: number; value: number; ramp: boolean };
class FakeParam {
  private points: Point[] = [];
  private base = 1;
  constructor(private clock: () => number) {}
  get value() {
    return this.at(this.clock());
  }
  set value(value: number) {
    this.base = value;
  }
  cancelScheduledValues(from: number) {
    this.points = this.points.filter((point) => point.at < from);
  }
  setValueAtTime(value: number, at: number) {
    this.points = [...this.points, { at, value, ramp: false }].sort((a, b) => a.at - b.at);
  }
  linearRampToValueAtTime(value: number, at: number) {
    this.points = [...this.points, { at, value, ramp: true }].sort((a, b) => a.at - b.at);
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
class FakeSource {
  buffer?: { layer: MusicLayer };
  loop = false;
  loopStart = 0;
  loopEnd = 0;
  startedAt?: number;
  offset?: number;
  stoppedAt?: number;
  gain?: FakeParam;
  onended?: () => void;
  connect(node: { gain?: FakeParam }) {
    this.gain = node.gain;
    return { connect: () => {} };
  }
  disconnect() {}
  start(at: number, offset: number) {
    this.startedAt = at;
    this.offset = offset;
  }
  stop(at: number) {
    this.stoppedAt = at;
  }
  /** Whether it sounds at `time`: started, not stopped, and turned up. */
  heardAt(time: number) {
    const playing = this.startedAt! <= time && (this.stoppedAt === undefined || time < this.stoppedAt);
    return playing ? this.gain!.at(time) : 0;
  }
}

function studio(failing: MusicLayer[] = []) {
  const clock = { now: 0 };
  const sources: FakeSource[] = [];
  const context = {
    get currentTime() {
      return clock.now;
    },
    createGain: () => ({ gain: new FakeParam(() => clock.now), connect: () => {}, disconnect: () => {} }),
    createBufferSource: () => {
      sources.push(new FakeSource());
      return sources.at(-1)!;
    },
    decodeAudioData: (data: { layer: MusicLayer }) => Promise.resolve(data),
  } as unknown as BaseAudioContext;
  const layerOf = (url: string) => musicLayers.find((layer) => musicUrls[layer] === url)!;
  const load = (url: string) =>
    failing.includes(layerOf(url))
      ? Promise.reject(new Error("offline"))
      : Promise.resolve({ layer: layerOf(url) } as unknown as ArrayBuffer);
  const player = new MusicPlayer(context, {} as AudioNode, load);
  const loop = (layer: MusicLayer) => sources.filter((source) => source.buffer?.layer === layer).at(-1)!;
  return { clock, sources, player, loop, failing };
}
const firstBar = musicRules.lead;
/** Just after the change that lands on the bar starting at `bar` has finished. */
const after = (bar: number) => bar + musicRules.layerOut + 0.01;

describe("what the music does for a moment of the flight", () => {
  it("plays the stage, brings the drums in for a patrol Warden, and changes section for the Super Warden", () => {
    expect(musicMoodOf({ ended: false, superWarden: false, patrolWarden: false })).toBe("stage");
    expect(musicMoodOf({ ended: false, superWarden: false, patrolWarden: true })).toBe("warden");
    expect(musicMoodOf({ ended: false, superWarden: true, patrolWarden: true })).toBe("boss");
  });

  it("stops when the run ends, whatever is in the sky", () => {
    expect(musicMoodOf({ ended: true, superWarden: true, patrolWarden: true })).toBe("silent");
  });
});

describe("the next bar", () => {
  it("is the bar that is starting, or the next one once a bar has begun", () => {
    expect(nextBarAt(10, 10)).toBeCloseTo(10);
    expect(nextBarAt(10, 10 + 3 * barSeconds)).toBeCloseTo(10 + 3 * barSeconds);
    expect(nextBarAt(10, 10.01)).toBeCloseTo(10 + barSeconds);
    expect(nextBarAt(10, 10 + 2.5 * barSeconds)).toBeCloseTo(10 + 3 * barSeconds);
  });

  it("is the first bar for music that has not started yet", () => {
    expect(nextBarAt(10, 9)).toBe(10);
  });
});

describe("the music player", () => {
  it("plays nothing until every loop has loaded, then starts what was last asked for", async () => {
    const { player, sources, loop } = studio();
    player.play("stage");
    expect(sources).toHaveLength(0);
    await player.preload();
    player.play("stage");
    expect(loop("stage-base").heardAt(firstBar)).toBe(1);
    expect(loop("stage-drums").heardAt(firstBar)).toBe(0);
  });

  it("stays silent while a loop is missing and tries that loop again", async () => {
    const { player, sources, failing } = studio(["boss-full"]);
    await player.preload();
    player.play("stage");
    expect(sources).toHaveLength(0);
    failing.length = 0;
    await player.preload();
    player.play("stage");
    expect(sources.length).toBeGreaterThan(0);
  });

  it("starts a section's loops together, each looping its eight bars inside the file's padding", async () => {
    const { player, loop } = studio();
    await player.preload();
    player.play("stage");
    const [base, drums] = [loop("stage-base"), loop("stage-drums")];
    expect(drums.startedAt).toBe(base.startedAt);
    for (const source of [base, drums]) {
      expect(source.loop).toBe(true);
      expect(source.offset).toBeCloseTo(loopPadSeconds);
      expect(source.loopStart).toBeCloseTo(loopPadSeconds);
      expect(source.loopEnd - source.loopStart).toBeCloseTo(loopSeconds);
    }
  });

  it("brings the drums in on the next bar and takes them out on a bar, without restarting anything", async () => {
    const { player, clock, sources, loop } = studio();
    await player.preload();
    player.play("stage");
    const started = sources.length;
    clock.now = firstBar + 2.4 * barSeconds;
    player.play("warden");
    const inBar = firstBar + 3 * barSeconds;
    expect(loop("stage-drums").heardAt(inBar - 0.01)).toBe(0);
    expect(loop("stage-drums").heardAt(after(inBar))).toBe(1);
    expect(loop("stage-base").heardAt(after(inBar))).toBe(1);

    clock.now = firstBar + 5.2 * barSeconds;
    player.play("stage");
    const outBar = firstBar + 6 * barSeconds;
    expect(loop("stage-drums").heardAt(outBar - 0.01)).toBe(1);
    expect(loop("stage-drums").heardAt(after(outBar))).toBe(0);
    expect(sources).toHaveLength(started);
  });

  it("starts the Super Warden's section on the next bar as the stage stops", async () => {
    const { player, clock, loop } = studio();
    await player.preload();
    player.play("warden");
    clock.now = firstBar + 9.5 * barSeconds;
    player.play("boss");
    const bar = firstBar + 10 * barSeconds;
    expect(loop("boss-full").startedAt).toBeCloseTo(bar);
    expect(loop("boss-full").heardAt(bar)).toBe(1);
    expect(loop("stage-base").heardAt(bar - 0.01)).toBe(1);
    expect(loop("stage-base").heardAt(after(bar))).toBe(0);
    expect(loop("stage-drums").heardAt(after(bar))).toBe(0);

    clock.now = bar + 0.1;
    player.play("boss");
    expect(loop("stage-base").stoppedAt).toBeGreaterThanOrEqual(bar + musicRules.sectionOut);
    expect(loop("boss-full").stoppedAt).toBeUndefined();
  });

  it("lets the old section finish fading when the next frame comes right on the bar", async () => {
    const { player, clock, loop } = studio();
    await player.preload();
    player.play("stage");
    clock.now = firstBar + 0.5 * barSeconds;
    player.play("boss");
    const bar = firstBar + barSeconds;
    clock.now = bar + 0.001;
    player.play("boss");
    expect(loop("stage-base").heardAt(bar + musicRules.sectionOut / 2)).toBeCloseTo(0.5);
  });

  it("ends everything when the run ends while a new section is still to come", async () => {
    const { player, clock, loop } = studio();
    await player.preload();
    player.play("stage");
    clock.now = firstBar + 0.5 * barSeconds;
    player.play("boss");
    clock.now = firstBar + 0.7 * barSeconds;
    player.play("silent");
    const later = clock.now + musicRules.endFade + 0.2;
    expect(loop("boss-full").heardAt(later)).toBe(0);
    expect(loop("stage-base").heardAt(later)).toBe(0);
  });

  it("starts the next flight's music while the last flight's is still fading", async () => {
    const { player, clock, sources } = studio();
    await player.preload();
    player.play("boss");
    clock.now = 20;
    player.play("silent");
    clock.now = 20.5;
    player.play("stage");
    const fresh = sources.filter((source) => source.buffer?.layer === "stage-base").at(-1)!;
    expect(fresh.heardAt(20.5 + musicRules.lead)).toBe(1);
    expect(sources[0].heardAt(20 + musicRules.endFade + 0.2)).toBe(0);
  });

  it("keeps the stage when the change of section is taken back before its bar", async () => {
    const { player, clock, loop } = studio();
    await player.preload();
    player.play("stage");
    clock.now = firstBar + 0.2 * barSeconds;
    player.play("boss");
    clock.now = firstBar + 0.6 * barSeconds;
    player.play("stage");
    const bar = firstBar + barSeconds;
    expect(loop("boss-full").heardAt(after(bar))).toBe(0);
    expect(loop("stage-base").heardAt(after(bar))).toBe(1);
  });

  it("fades away when the run ends and starts from its first bar on the next flight", async () => {
    const { player, clock, loop } = studio();
    await player.preload();
    player.play("boss");
    const first = loop("boss-full");
    clock.now = 20;
    player.play("silent");
    expect(first.heardAt(20 + musicRules.endFade / 2)).toBeCloseTo(0.5);
    expect(first.heardAt(20 + musicRules.endFade + 0.1)).toBe(0);

    clock.now = 30;
    player.play("stage");
    expect(loop("stage-base").startedAt).toBeCloseTo(30 + musicRules.lead);
    expect(loop("stage-base").heardAt(30 + musicRules.lead)).toBe(1);
  });
});
