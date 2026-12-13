// Pre-rendered cockpit voice clips, made by scripts/generate-voice.sh. They play
// through the game's Web Audio graph, which the sound button unlocks. Safari's
// speech engine stays silent when asked to speak outside a user gesture.
export const voiceLines = ["lock", "ahead", "free", "defensive", "roll", "spread", "trailing"] as const;
export type VoiceLine = (typeof voiceLines)[number];

export const formationVoice = {
  Ahead: "ahead",
  Free: "free",
  Defensive: "defensive",
  Roll: "roll",
  Spread: "spread",
  Trailing: "trailing",
} as const satisfies Record<string, VoiceLine>;

// Each URL is written out so Vite bundles the clip and applies the site base path.
const clipUrls: Record<VoiceLine, string> = {
  lock: new URL("./voice/lock.mp3", import.meta.url).href,
  ahead: new URL("./voice/ahead.mp3", import.meta.url).href,
  free: new URL("./voice/free.mp3", import.meta.url).href,
  defensive: new URL("./voice/defensive.mp3", import.meta.url).href,
  roll: new URL("./voice/roll.mp3", import.meta.url).href,
  spread: new URL("./voice/spread.mp3", import.meta.url).href,
  trailing: new URL("./voice/trailing.mp3", import.meta.url).href,
};

// The clips are loudness-matched near -16 LUFS; this sets them just under the effects.
const voiceGain = 0.8;
// A line asked for before its clip decoded still plays if the clip arrives within this many
// seconds; later, it would describe something that is no longer happening.
const lateLineLimit = 0.5;

export type ClipLoader = (url: string) => Promise<ArrayBuffer>;

async function fetchClip(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.arrayBuffer();
}

export class VoicePlayer {
  private clips = new Map<VoiceLine, AudioBuffer>();
  private loading = new Map<VoiceLine, Promise<void>>();
  private speaking?: AudioBufferSourceNode;
  private waiting?: { line: VoiceLine; askedAt: number };

  constructor(
    private context: BaseAudioContext,
    private output: AudioNode,
    private load: ClipLoader = fetchClip,
  ) {}

  /** Loads every clip not already loaded or loading. A clip that failed is tried again. */
  preload() {
    return Promise.all(voiceLines.map((line) => this.loadClip(line))).then(() => undefined);
  }

  /**
   * Speaks a line, cutting off any line still playing. If its clip has not loaded, returns false
   * and keeps the line, replacing any line already waiting, to play when the clip arrives.
   */
  say(line: VoiceLine) {
    const clip = this.clips.get(line);
    if (!clip) {
      this.waiting = { line, askedAt: this.context.currentTime };
      return false;
    }
    this.waiting = undefined;
    this.speaking?.stop();
    const source = this.context.createBufferSource();
    const level = this.context.createGain();
    source.buffer = clip;
    level.gain.value = voiceGain;
    source.connect(level).connect(this.output);
    source.onended = () => {
      source.disconnect();
      level.disconnect();
      if (this.speaking === source) this.speaking = undefined;
    };
    source.start();
    this.speaking = source;
    return true;
  }

  /** Drops the line waiting for its clip, for example when sound is muted. */
  cancelWaiting() {
    this.waiting = undefined;
  }

  private playWaiting(line: VoiceLine) {
    if (this.waiting?.line !== line) return;
    if (this.context.currentTime - this.waiting.askedAt <= lateLineLimit) this.say(line);
    else this.waiting = undefined;
  }

  private loadClip(line: VoiceLine) {
    if (this.clips.has(line)) return Promise.resolve();
    let pending = this.loading.get(line);
    if (!pending) {
      pending = this.load(clipUrls[line])
        .then((data) => this.context.decodeAudioData(data))
        .then((clip) => {
          this.clips.set(line, clip);
          this.playWaiting(line);
        })
        .catch((error) =>
          console.warn(`Voice clip "${line}" did not load; it is tried again when sound is next enabled.`, error),
        )
        .finally(() => this.loading.delete(line));
      this.loading.set(line, pending);
    }
    return pending;
  }
}
