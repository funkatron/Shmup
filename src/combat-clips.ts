// The cannon, the hits on enemies and on the fighter, and the explosions, made by scripts/generate-combat-sounds.py.
// Each comes in several versions that take turns, so a run of them does not sound like a machine repeating itself.
import { cruiseHull } from "./cruise-missile";

export const combatSounds = [
  "hit-small",
  "hit-large",
  "cannon",
  "hull-slam",
  "ship-lost",
  "explosion-small",
  "explosion-medium",
  "explosion-large",
] as const;
export type CombatSound = (typeof combatSounds)[number];
export type EnemyHitSize = "small" | "large";

const files = import.meta.glob<string>("./combat/*.wav", { eager: true, query: "?url", import: "default" });
/** The address of every version of each sound. */
export const combatClipUrls = Object.fromEntries(
  combatSounds.map((sound) => [
    sound,
    Object.keys(files)
      .filter((path) => path.startsWith(`./combat/${sound}-`))
      .map((path) => files[path]),
  ]),
) as Record<CombatSound, string[]>;

/** Hulls that sound small when hit: raiders, stalkers and strikers share the one hull, and a cruise missile is smaller still. */
const smallHulls: readonly string[] = ["raider", cruiseHull];
/** Every other hull that survives a hit is a big ship. */
export const hitSizeOf = (hull: string): EnemyHitSize => (smallHulls.includes(hull) ? "small" : "large");

export type ClipLoader = (url: string) => Promise<ArrayBuffer>;

async function fetchClip(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.arrayBuffer();
}

export class CombatClips {
  private clips = new Map<string, AudioBuffer>();
  private loading = new Set<string>();
  private last = new Map<CombatSound, AudioBuffer>();

  constructor(
    private context: BaseAudioContext,
    private load: ClipLoader = fetchClip,
  ) {}

  /** Loads every version not already loaded or loading. One that failed is tried again on the next call. */
  async preload() {
    const missing = combatSounds
      .flatMap((sound) => combatClipUrls[sound])
      .filter((url) => !this.clips.has(url) && !this.loading.has(url));
    await Promise.all(missing.map((url) => this.loadClip(url)));
  }

  /** A version of this sound, never the one it gave last; nothing until one has loaded. */
  next(sound: CombatSound, random: () => number = Math.random) {
    const ready = combatClipUrls[sound].flatMap((url) => this.clips.get(url) ?? []);
    const fresh = ready.length > 1 ? ready.filter((clip) => clip !== this.last.get(sound)) : ready;
    const clip = fresh[Math.floor(random() * fresh.length)] as AudioBuffer | undefined;
    if (clip) this.last.set(sound, clip);
    return clip;
  }

  private async loadClip(url: string) {
    this.loading.add(url);
    try {
      this.clips.set(url, await this.context.decodeAudioData(await this.load(url)));
    } catch (error) {
      console.warn(`Combat sound "${url}" did not load; it is tried again when sound is next enabled.`, error);
    } finally {
      this.loading.delete(url);
    }
  }
}
