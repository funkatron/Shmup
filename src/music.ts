// Plays the music's loops on the audio clock: one section loops until another is asked for, and the new one
// starts on the next bar as the old one stops. Nothing here uses a timer; the browser's audio clock does the
// timing, and `play` only has to be called often.
import {
  musicRules,
  musicSections,
  musicUrls,
  nextBarAt,
  sectionTimes,
  type MusicMood,
  type MusicSection,
} from "./music-score";

export type ClipLoader = (url: string) => Promise<ArrayBuffer>;

async function fetchClip(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.arrayBuffer();
}

/** `endsAt` is set on a section that is played once. */
type Playing = {
  section: MusicSection;
  startsAt: number;
  endsAt?: number;
  source: AudioBufferSourceNode;
  gain: GainNode;
};

export class MusicPlayer {
  private loops = new Map<MusicSection, AudioBuffer>();
  private loading = new Set<MusicSection>();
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
    const missing = musicSections.filter((section) => !this.loops.has(section) && !this.loading.has(section));
    await Promise.all(missing.map((section) => this.loadLoop(section)));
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
    if (this.current?.endsAt !== undefined && now >= this.current.endsAt) this.current = undefined;
    if (mood === this.mood || this.loops.size < musicSections.length) return;
    this.mood = mood;
    if (this.coming) {
      this.stop(this.coming, now);
      this.coming = undefined;
    }
    if (mood === "silent") {
      if (this.current) {
        this.turn(this.current.gain.gain, 0, now, now, musicRules.endFade);
        this.stop(this.current, now + musicRules.endFade + musicRules.lead);
      }
      this.current = undefined;
      return;
    }
    if (!this.current) {
      this.current = this.start(mood, now + musicRules.lead);
      return;
    }
    if (this.current.section === mood) {
      // The change of section that was to silence it has been taken back.
      this.turn(this.current.gain.gain, 1, now, now, musicRules.sectionOut);
      return;
    }
    const bar = nextBarAt(this.current.startsAt, now + musicRules.lead);
    this.turn(this.current.gain.gain, 0, now, bar, musicRules.sectionOut);
    this.coming = this.start(mood, bar);
  }

  /** `section` from its first bar at `startsAt`: its intro once, if it has one, and then its loop; or the whole of it once. */
  private start(section: MusicSection, startsAt: number): Playing {
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    const times = sectionTimes(section);
    source.buffer = this.loops.get(section)!;
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    if (times.loop) {
      source.loop = true;
      source.loopStart = times.loop.start;
      source.loopEnd = times.loop.end;
    }
    source.connect(gain).connect(this.output);
    source.start(startsAt, times.start);
    return { section, startsAt, endsAt: times.seconds && startsAt + times.seconds, source, gain };
  }

  /** Holds `param` where it is until `at`, then takes it to `level` over `seconds`, replacing any change still to come. */
  private turn(param: AudioParam, level: number, now: number, at: number, seconds: number) {
    const from = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(from, now);
    param.setValueAtTime(from, at);
    param.linearRampToValueAtTime(level, at + seconds);
  }

  private stop({ source }: Playing, at: number) {
    source.stop(at);
  }

  private async loadLoop(section: MusicSection) {
    this.loading.add(section);
    try {
      this.loops.set(section, await this.context.decodeAudioData(await this.load(musicUrls[section])));
    } catch (error) {
      console.warn(`Music loop "${section}" did not load; it is tried again when sound is next enabled.`, error);
    } finally {
      this.loading.delete(section);
    }
  }
}
