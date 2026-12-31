import { describe, expect, it } from "vitest";
import { MusicPlayer } from "./music";
import {
  barSeconds,
  loopPadSeconds,
  musicMoodOf,
  musicRules,
  musicSections,
  musicUrls,
  nextBarAt,
  type MusicSection,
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
  buffer?: { section: MusicSection };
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

function studio(failing: MusicSection[] = []) {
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
    decodeAudioData: (data: { section: MusicSection }) => Promise.resolve(data),
  } as unknown as BaseAudioContext;
  const sectionOf = (url: string) => musicSections.find((section) => musicUrls[section] === url)!;
  const load = (url: string) =>
    failing.includes(sectionOf(url))
      ? Promise.reject(new Error("offline"))
      : Promise.resolve({ section: sectionOf(url) } as unknown as ArrayBuffer);
  const player = new MusicPlayer(context, {} as AudioNode, load);
  /** The loop of `section` started last. */
  const loop = (section: MusicSection) => sources.filter((source) => source.buffer?.section === section).at(-1)!;
  return { clock, sources, player, loop, failing };
}
const firstBar = musicRules.lead;
/** Just after the change that lands on the bar starting at `bar` has finished. */
const after = (bar: number) => bar + musicRules.sectionOut + 0.01;

describe("what the music does for a moment of the flight", () => {
  const far = 100;

  it("plays each district's own section", () => {
    for (const district of ["port", "yard", "valley", "reactor", "crown"] as const) {
      expect(musicMoodOf({ untilBoss: far, district })).toBe(district);
    }
  });

  it("warns of the Super Warden for the last eight bars before it, then plays its section", () => {
    expect(musicMoodOf({ untilBoss: 8 * barSeconds + 0.1, district: "crown" })).toBe("crown");
    expect(musicMoodOf({ untilBoss: 8 * barSeconds - 0.1, district: "crown" })).toBe("warning");
    expect(musicMoodOf({ untilBoss: 0, district: "crown" })).toBe("boss");
  });

  it("plays the ending when the run is cleared, and nothing when it is lost", () => {
    expect(musicMoodOf({ ending: "cleared", untilBoss: -30, district: "crown" })).toBe("clear");
    expect(musicMoodOf({ ending: "lost", untilBoss: -30, district: "crown" })).toBe("silent");
    expect(musicMoodOf({ ending: "lost", untilBoss: far, district: "port" })).toBe("silent");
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
    player.play("port");
    expect(sources).toHaveLength(0);
    await player.preload();
    player.play("port");
    expect(sources).toHaveLength(1);
    expect(loop("port").heardAt(firstBar)).toBe(1);
  });

  it("stays silent while a loop is missing and tries that loop again", async () => {
    const { player, sources, failing } = studio(["boss"]);
    await player.preload();
    player.play("port");
    expect(sources).toHaveLength(0);
    failing.length = 0;
    await player.preload();
    player.play("port");
    expect(sources).toHaveLength(1);
  });

  it("loops a section's eight bars inside the file's padding", async () => {
    const { player, loop } = studio();
    await player.preload();
    player.play("yard");
    const source = loop("yard");
    expect(source.loop).toBe(true);
    expect(source.offset).toBeCloseTo(loopPadSeconds);
    expect(source.loopStart).toBeCloseTo(loopPadSeconds);
    expect(source.loopEnd - source.loopStart).toBeCloseTo(8 * barSeconds);
  });

  it("opens the Neon Port with eight bars played once, then loops the eight after them", async () => {
    const { player, loop } = studio();
    await player.preload();
    player.play("port");
    const source = loop("port");
    expect(source.offset).toBeCloseTo(loopPadSeconds);
    expect(source.loopStart - source.offset!).toBeCloseTo(8 * barSeconds);
    expect(source.loopEnd - source.loopStart).toBeCloseTo(8 * barSeconds);
  });

  it("plays the ending once, from the bar the Super Warden's section stops on", async () => {
    const { player, clock, loop } = studio();
    await player.preload();
    player.play("boss");
    clock.now = firstBar + 4.5 * barSeconds;
    player.play("clear");
    const bar = firstBar + 5 * barSeconds;
    expect(loop("clear").startedAt).toBeCloseTo(bar);
    expect(loop("clear").loop).toBe(false);
    expect(loop("boss").heardAt(after(bar))).toBe(0);
  });

  it("starts the next flight's music at once when the ending has played out", async () => {
    const { player, clock, loop } = studio();
    await player.preload();
    player.play("boss");
    clock.now = firstBar + 0.5 * barSeconds;
    player.play("clear");
    for (const bars of [1.5, 3, 7.3]) {
      clock.now = firstBar + bars * barSeconds;
      player.play("clear");
    }
    player.play("port");
    expect(loop("port").startedAt).toBeCloseTo(clock.now + musicRules.lead);
  });

  it("moves from the ending to the next flight's music on a bar when it is still ringing", async () => {
    const { player, clock, loop } = studio();
    await player.preload();
    player.play("clear");
    clock.now = firstBar + 1.5 * barSeconds;
    player.play("port");
    const bar = firstBar + 2 * barSeconds;
    expect(loop("port").startedAt).toBeCloseTo(bar);
    expect(loop("clear").heardAt(after(bar))).toBe(0);
  });

  it("starts nothing new while the same section is asked for again", async () => {
    const { player, clock, sources } = studio();
    await player.preload();
    player.play("port");
    clock.now = 40;
    player.play("port");
    expect(sources).toHaveLength(1);
  });

  it("starts the next district's section on the next bar as the last one stops", async () => {
    const { player, clock, loop } = studio();
    await player.preload();
    player.play("port");
    clock.now = firstBar + 9.5 * barSeconds;
    player.play("yard");
    const bar = firstBar + 10 * barSeconds;
    expect(loop("yard").startedAt).toBeCloseTo(bar);
    expect(loop("yard").heardAt(bar)).toBe(1);
    expect(loop("port").heardAt(bar - 0.01)).toBe(1);
    expect(loop("port").heardAt(after(bar))).toBe(0);

    clock.now = bar + 0.1;
    player.play("yard");
    expect(loop("port").stoppedAt).toBeGreaterThanOrEqual(bar + musicRules.sectionOut);
    expect(loop("yard").stoppedAt).toBeUndefined();
  });

  it("lets the old section finish fading when the next frame comes right on the bar", async () => {
    const { player, clock, loop } = studio();
    await player.preload();
    player.play("crown");
    clock.now = firstBar + 0.5 * barSeconds;
    player.play("boss");
    const bar = firstBar + barSeconds;
    clock.now = bar + 0.001;
    player.play("boss");
    expect(loop("crown").heardAt(bar + musicRules.sectionOut / 2)).toBeCloseTo(0.5);
  });

  it("keeps the section it has when the change is taken back before its bar", async () => {
    const { player, clock, loop } = studio();
    await player.preload();
    player.play("crown");
    clock.now = firstBar + 0.2 * barSeconds;
    player.play("boss");
    clock.now = firstBar + 0.6 * barSeconds;
    player.play("crown");
    const bar = firstBar + barSeconds;
    expect(loop("boss").heardAt(after(bar))).toBe(0);
    expect(loop("crown").heardAt(after(bar))).toBe(1);
  });

  it("plays only the last section asked for when two changes come within one bar", async () => {
    const { player, clock, loop } = studio();
    await player.preload();
    player.play("port");
    clock.now = firstBar + 0.2 * barSeconds;
    player.play("yard");
    clock.now = firstBar + 0.6 * barSeconds;
    player.play("valley");
    const bar = firstBar + barSeconds;
    expect(loop("yard").heardAt(after(bar))).toBe(0);
    expect(loop("valley").startedAt).toBeCloseTo(bar);
    expect(loop("valley").heardAt(after(bar))).toBe(1);
    expect(loop("port").heardAt(after(bar))).toBe(0);
  });

  it("ends everything when the run ends while a new section is still to come", async () => {
    const { player, clock, loop } = studio();
    await player.preload();
    player.play("crown");
    clock.now = firstBar + 0.5 * barSeconds;
    player.play("boss");
    clock.now = firstBar + 0.7 * barSeconds;
    player.play("silent");
    const later = clock.now + musicRules.endFade + 0.2;
    expect(loop("boss").heardAt(later)).toBe(0);
    expect(loop("crown").heardAt(later)).toBe(0);
  });

  it("fades away when the run ends and starts from its first bar on the next flight", async () => {
    const { player, clock, loop } = studio();
    await player.preload();
    player.play("boss");
    clock.now = 20;
    player.play("silent");
    expect(loop("boss").heardAt(20 + musicRules.endFade / 2)).toBeCloseTo(0.5);
    expect(loop("boss").heardAt(20 + musicRules.endFade + 0.1)).toBe(0);

    clock.now = 20.5;
    player.play("port");
    expect(loop("port").startedAt).toBeCloseTo(20.5 + musicRules.lead);
    expect(loop("port").heardAt(20.5 + musicRules.lead)).toBe(1);
  });
});
