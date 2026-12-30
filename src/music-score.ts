// The music: which loops there are, which of them each moment of a flight plays, and when a change may land.
// The loops are cut from Edward's own stems (as Dead Agent) by scripts/cut-music-loops.py. This is the trial of
// issue #201: one song, "Subsystem (2020 Remaster)", played as a tracker would, in layers and sections that
// change on the bar.

/** The song's tempo. Every loop is cut to it, so a bar is the same length in all of them. */
export const musicTempo = { beatsPerMinute: 110, beatsPerBar: 4 };
export const beatSeconds = 60 / musicTempo.beatsPerMinute;
export const barSeconds = musicTempo.beatsPerBar * beatSeconds;
const loopBars = 8;
export const loopSeconds = loopBars * barSeconds;
/**
 * Each file holds this much of the loop's own end before the loop and of its own start after it, so the loop
 * joins inside the file and not at its edge. Keep in step with scripts/cut-music-loops.py.
 */
export const loopPadSeconds = 0.1;

export const musicLayers = ["stage-base", "stage-drums", "boss-full"] as const;
export type MusicLayer = (typeof musicLayers)[number];

// Each URL is written out so Vite bundles the loop and applies the site base path.
export const musicUrls: Record<MusicLayer, string> = {
  "stage-base": new URL("./music/stage-base.mp3", import.meta.url).href,
  "stage-drums": new URL("./music/stage-drums.mp3", import.meta.url).href,
  "boss-full": new URL("./music/boss-full.mp3", import.meta.url).href,
};

/** Loops cut from the same bars. They start together and stay in step, so any of them can come and go. */
export const musicSections = {
  stage: ["stage-base", "stage-drums"],
  boss: ["boss-full"],
} as const satisfies Record<string, readonly MusicLayer[]>;
export type MusicSection = keyof typeof musicSections;

/** What the music is doing: nothing, or one of the moments below. */
export type MusicMood = "silent" | "stage" | "warden" | "boss";

/** The section each moment plays, and which of its layers are heard. */
export const musicMoods: Record<
  Exclude<MusicMood, "silent">,
  { section: MusicSection; heard: readonly MusicLayer[] }
> = {
  /** Flying a district: the bass and the synths. */
  stage: { section: "stage", heard: ["stage-base"] },
  /** A patrol Warden is out: the drums come in. */
  warden: { section: "stage", heard: ["stage-base", "stage-drums"] },
  /** The Super Warden: the heavier section. */
  boss: { section: "boss", heard: ["boss-full"] },
};

export const musicRules = {
  /** How loud the music is against its files, before the Sound slider. The files are near -16 LUFS with every layer in. */
  gain: 0.5,
  /** How far ahead of the audio clock anything is scheduled (seconds), so that it starts on time. */
  lead: 0.05,
  /** Seconds a layer takes to come in on its bar, and to go out from it. */
  layerIn: 0.02,
  layerOut: beatSeconds,
  /** Seconds the old section takes to go once the new one starts on the bar. */
  sectionOut: 0.03,
  /** Seconds the music takes to fade away when the run ends. */
  endFade: 1.5,
  /** What the music does under a hit on the fighter. The super bomb drops it with everything else. */
  hitDuck: { level: 0.5, attack: 0.01, hold: 0.15, release: 0.3 },
};

/** What the music should be doing, from what is happening in the flight. */
export function musicMoodOf(flight: { ended: boolean; superWarden: boolean; patrolWarden: boolean }): MusicMood {
  if (flight.ended) return "silent";
  if (flight.superWarden) return "boss";
  return flight.patrolWarden ? "warden" : "stage";
}

/** The start of the first bar at or after `earliest`, for music whose first bar started at `startedAt`. */
export function nextBarAt(startedAt: number, earliest: number) {
  const bars = Math.max(0, Math.ceil((earliest - startedAt) / barSeconds - 1e-9));
  return startedAt + bars * barSeconds;
}
