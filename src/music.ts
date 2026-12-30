// Plays the music's loops on the audio clock: layers of one section start together and stay in step, a layer
// comes in or goes out on the next bar, and a new section starts on the next bar as the old one stops. Nothing
// here uses a timer; the browser's audio clock does the timing, and `play` only has to be called often.
import {
  loopPadSeconds,
  loopSeconds,
  musicLayers,
  musicMoods,
  musicRules,
  musicSections,
  musicUrls,
  nextBarAt,
  type MusicLayer,
  type MusicMood,
  type MusicSection,
} from "./music-score";

export type ClipLoader = (url: string) => Promise<ArrayBuffer>;

async function fetchClip(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.arrayBuffer();
}

type Voice = { source: AudioBufferSourceNode; gain: GainNode };
type Playing = { section: MusicSection; startsAt: number; voices: Map<MusicLayer, Voice> };

export class MusicPlayer {
  private loops = new Map<MusicLayer, AudioBuffer>();
  private loading = new Set<MusicLayer>();
  private mood: MusicMood = "silent";
  private current?: Playing;
  /** A section set to start on a coming bar, when `current` goes. */
  private coming?: Playing;

  constructor(
    private context: BaseAudioContext,
    private output: AudioNode,
    private load: ClipLoader = fetchClip,
  ) {}

  /** Loads every loop not already loaded or loading. One that failed is tried again on the next call. */
  async preload() {
    const missing = musicLayers.filter((layer) => !this.loops.has(layer) && !this.loading.has(layer));
    await Promise.all(missing.map((layer) => this.loadLoop(layer)));
  }

  /**
   * Makes the music do `mood`, from the next bar where it is already playing. Call it every frame: a change
   * waits here until every loop has loaded, and a section that has been replaced is cleared away.
   */
  play(mood: MusicMood) {
    const now = this.context.currentTime;
    if (this.coming && now >= this.coming.startsAt) {
      // Not before it has faded, or it would end with a click.
      if (this.current) this.stop(this.current, Math.max(now, this.coming.startsAt + musicRules.sectionOut));
      this.current = this.coming;
      this.coming = undefined;
    }
    if (mood === this.mood || this.loops.size < musicLayers.length) return;
    this.mood = mood;
    if (this.coming) {
      this.stop(this.coming, now);
      this.coming = undefined;
    }
    if (mood === "silent") {
      if (this.current) this.fadeAway(this.current, now);
      this.current = undefined;
      return;
    }
    const { section, heard } = musicMoods[mood];
    if (!this.current) {
      this.current = this.start(section, heard, now + musicRules.lead);
      return;
    }
    const bar = nextBarAt(this.current.startsAt, now + musicRules.lead);
    if (this.current.section === section) {
      for (const [layer, { gain }] of this.current.voices) {
        const level = Number(heard.includes(layer));
        const rising = level > gain.gain.value;
        this.turn(gain.gain, level, now, bar, rising ? musicRules.layerIn : musicRules.layerOut);
      }
      return;
    }
    for (const { gain } of this.current.voices.values()) this.turn(gain.gain, 0, now, bar, musicRules.sectionOut);
    this.coming = this.start(section, heard, bar);
  }

  /** Every loop of `section` from its first bar at `startsAt`, with only the `heard` ones up. */
  private start(section: MusicSection, heard: readonly MusicLayer[], startsAt: number): Playing {
    const voices = new Map<MusicLayer, Voice>();
    for (const layer of musicSections[section]) {
      const source = this.context.createBufferSource();
      const gain = this.context.createGain();
      source.buffer = this.loops.get(layer)!;
      source.loop = true;
      source.loopStart = loopPadSeconds;
      source.loopEnd = loopPadSeconds + loopSeconds;
      gain.gain.value = Number(heard.includes(layer));
      source.connect(gain).connect(this.output);
      source.start(startsAt, loopPadSeconds);
      voices.set(layer, { source, gain });
    }
    return { section, startsAt, voices };
  }

  /** Holds `param` where it is until `at`, then takes it to `level` over `seconds`, replacing any change still to come. */
  private turn(param: AudioParam, level: number, now: number, at: number, seconds: number) {
    const from = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(from, now);
    param.setValueAtTime(from, at);
    param.linearRampToValueAtTime(level, at + seconds);
  }

  private fadeAway(playing: Playing, now: number) {
    for (const { gain } of playing.voices.values()) this.turn(gain.gain, 0, now, now, musicRules.endFade);
    this.stop(playing, now + musicRules.endFade + musicRules.lead);
  }

  private stop(playing: Playing, at: number) {
    for (const { source, gain } of playing.voices.values()) {
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
      };
      source.stop(at);
    }
  }

  private async loadLoop(layer: MusicLayer) {
    this.loading.add(layer);
    try {
      this.loops.set(layer, await this.context.decodeAudioData(await this.load(musicUrls[layer])));
    } catch (error) {
      console.warn(`Music loop "${layer}" did not load; it is tried again when sound is next enabled.`, error);
    } finally {
      this.loading.delete(layer);
    }
  }
}
