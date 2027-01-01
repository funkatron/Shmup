// The music: which loops there are, which of them each moment of a flight plays, and when a change may land.
// The loops are cut from Edward's own stems (as Dead Agent) by scripts/cut-music-loops.py. This is the trial of
// issue #201: one song, "Subsystem (2020 Remaster)", played as a tracker would, in sections that change on
// the bar.

/** The song's tempo. Every loop is cut to it, so a bar is the same length in all of them. */
export const musicTempo = { beatsPerMinute: 110, beatsPerBar: 4 };
export const beatSeconds = 60 / musicTempo.beatsPerMinute;
export const barSeconds = musicTempo.beatsPerBar * beatSeconds;
const loopBars = 8;
/**
 * Each file holds this much of the loop's own end before the loop and of its own start after it, so the loop
 * joins inside the file and not at its edge. Keep in step with scripts/cut-music-loops.py.
 */
export const loopPadSeconds = 0.1;
/**
 * The bars in a section's file, where it is not only a loop of eight: `intro` is played once before the loop, and
 * `ending` once with no loop after it. The Neon Port opens with the song's own opening, whose drums play a bar and
 * rest a bar, and then its loop has drums that do not stop (Edward, 2026-12-31). Keep in step with
 * scripts/cut-music-loops.py.
 */
const sectionBars: Partial<Record<MusicSection, { intro?: number; ending?: number }>> = {
  port: { intro: 8 },
  clear: { ending: 4 },
};

/** Where in a section's file (seconds) it starts, and which part of the file then repeats, if any does. */
export function sectionTimes(section: MusicSection) {
  const { intro = 0, ending } = sectionBars[section] ?? {};
  const start = loopPadSeconds;
  if (ending) return { start, seconds: ending * barSeconds };
  const loopStart = start + intro * barSeconds;
  return { start, loop: { start: loopStart, end: loopStart + loopBars * barSeconds } };
}

/**
 * One section for each district of the route, named as the district is (src/meridian.ts), one for the bars before
 * the Super Warden, one for the Super Warden, and one for the end of a cleared run.
 */
export const musicSections = ["port", "yard", "valley", "reactor", "crown", "warning", "boss", "clear"] as const;
export type MusicSection = (typeof musicSections)[number];
export type DistrictMusic = Exclude<MusicSection, "warning" | "boss" | "clear">;

// Each URL is written out so Vite bundles the loop and applies the site base path.
export const musicUrls: Record<MusicSection, string> = {
  port: new URL("./music/port.mp3", import.meta.url).href,
  yard: new URL("./music/yard.mp3", import.meta.url).href,
  valley: new URL("./music/valley.mp3", import.meta.url).href,
  reactor: new URL("./music/reactor.mp3", import.meta.url).href,
  crown: new URL("./music/crown.mp3", import.meta.url).href,
  warning: new URL("./music/warning.mp3", import.meta.url).href,
  boss: new URL("./music/boss.mp3", import.meta.url).href,
  clear: new URL("./music/clear.mp3", import.meta.url).href,
};

/** What the music is doing: nothing, or one of its sections. */
export type MusicMood = "silent" | MusicSection;

export const musicRules = {
  /**
   * How loud the music is against its files, before the Sound slider. The files climb from -18 LUFS in the Neon
   * Port to -15 for the Super Warden. Edward on the iPad, at half this: "Too quiet" (2026-12-30).
   */
  gain: 1,
  /** How far ahead of the audio clock anything is scheduled (seconds), so that it starts on time. */
  lead: 0.05,
  /** Seconds the old section takes to go once the new one starts on the bar. */
  sectionOut: 0.03,
  /** Seconds before the Super Warden that its warning is asked for: the length of the warning, so it plays once through. */
  warningSeconds: 8 * barSeconds,
  /** Seconds the music takes to fade away when the run is lost. */
  endFade: 1.5,
  /** How loud it plays on while a flight is paused (Edward, 2027-01-01: "Play on, quieter"), and the seconds it takes to get there. */
  paused: { level: 0.35, seconds: 0.2 },
  /** What the music does under a hit on the fighter. The super bomb drops it with everything else. */
  hitDuck: { level: 0.5, attack: 0.01, hold: 0.15, release: 0.3 },
};

/** What the music should be doing, from what is happening in the flight. */
export function musicMoodOf(flight: {
  ending?: "cleared" | "lost";
  /** Seconds of the route left before the Super Warden. */
  untilBoss: number;
  district: DistrictMusic;
}): MusicMood {
  if (flight.ending) return flight.ending === "cleared" ? "clear" : "silent";
  if (flight.untilBoss <= 0) return "boss";
  return flight.untilBoss <= musicRules.warningSeconds ? "warning" : flight.district;
}

/** The start of the first bar at or after `earliest`, for music whose first bar started at `startedAt`. */
export function nextBarAt(startedAt: number, earliest: number) {
  const bars = Math.max(0, Math.ceil((earliest - startedAt) / barSeconds - 1e-9));
  return startedAt + bars * barSeconds;
}
