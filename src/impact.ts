import { browserStorage, readSaved, saveKeys, writeSaved } from "./save";
import { CombatClips, type EnemyHitSize } from "./combat-clips";
import {
  enemyFireGain,
  cannonClip,
  enemyHitSound,
  explosionSound,
  fighterHitClips,
  fighterHitDucks,
  fighterHitGains,
  isFighterHit,
  soundLevels,
  type Duck,
  type ExplosionSize,
} from "./sound-levels";
import { MusicPlayer } from "./music";
import { musicRules, type MusicMood } from "./music-score";
import { VoicePlayer, type VoiceLine } from "./voice";

// Generate one impact per hull and cache it for successive hits.
export type Hull = "scout" | "raider" | "carrier";
const hullSizes: Record<Hull, ExplosionSize> = { scout: "small", raider: "medium", carrier: "large" };
const profiles = {
  scout: { start: 91, end: 63, seconds: 0.32, decay: 0.4, lowMidDb: 3, fragments: 3 },
  raider: { start: 88, end: 66, seconds: 0.65, decay: 0.62, lowMidDb: 6, fragments: 5 },
  carrier: { start: 70, end: 52, seconds: 0.85, decay: 1.05, lowMidDb: 8, fragments: 7 },
};
// Start time, strength, and damping time of successive hull fractures (seconds).
const fractures: Record<Hull, [number, number, number][]> = {
  scout: [
    [0, 0.88, 0.088],
    [0.034, 0.61, 0.096],
    [0.091, 0.32, 0.085],
  ],
  raider: [
    [0, 1, 0.09],
    [0.071, 0.86, 0.11],
    [0.19, 0.72, 0.1],
    [0.34, 0.46, 0.11],
  ],
  carrier: [
    [0, 1, 0.12],
    [0.095, 0.94, 0.15],
    [0.23, 0.82, 0.14],
    [0.39, 0.59, 0.14],
    [0.56, 0.4, 0.13],
  ],
};
export function fragments(hull: Hull) {
  return profiles[hull].fragments;
}

function synth(context: AudioContext, hull: Hull) {
  const { start, end, seconds, decay } = profiles[hull];
  const rate = context.sampleRate;
  const dryLength = Math.ceil(rate * seconds);
  const buffer = context.createBuffer(1, dryLength + Math.ceil(rate * decay), rate);
  const samples = buffer.getChannelData(0);
  let phase = 0;
  let rubble = 0;
  let held = 0;
  let nextLatch = 0;
  for (let i = 0; i < dryLength; i++) {
    const t = i / rate;
    const progress = t / seconds;
    phase += (2 * Math.PI * (end + (start - end) * Math.exp(-8 * progress))) / rate;

    const body = Math.tanh(2 * Math.sin(phase) + 0.4 * Math.sin(2 * phase));
    const attack = Math.min(1, t / 0.002);
    const envelope = attack * (1 - progress) ** 2;
    // Hold at 8 kHz without an anti-alias filter, quantize to 32 levels,
    // then apply the envelope so the last step decays cleanly to silence.
    if (i >= nextLatch) {
      const noise = Math.random() * 2 - 1;
      const brightness = (hull === "scout" ? 0.43 : 0.5) * Math.exp(-3.6 * progress);
      rubble += (0.085 + brightness) * (noise - rubble);
      const raw = Math.tanh(2.8 * rubble + brightness * noise);
      held = Math.round((raw + 1) * 15.5) / 15.5 - 1;
      let gain = 0;
      for (const [onset, strength, damping] of fractures[hull]) {
        const age = t - onset;
        if (age < 0) break;
        gain += strength * Math.min(1, age / 0.005) * Math.exp(-age / damping);
      }
      held *= gain;
      nextLatch += rate / 8000;
    }
    samples[i] = envelope * body * (hull === "scout" ? 0.14 : 0.19);
    samples[i] += held * 0.43 * attack * Math.min(1, (seconds - t) / 0.035);
  }
  boostLowMids(samples.subarray(0, dryLength), rate, profiles[hull].lowMidDb);
  reverberate(samples, dryLength, rate, decay);
  return buffer;
}

// A broad 300 Hz bell adds body to the fractures and their reflections.
function boostLowMids(samples: Float32Array, rate: number, gainDb: number) {
  const omega = (2 * Math.PI * 300) / rate;
  const gain = 10 ** (gainDb / 40);
  const alpha = Math.sin(omega) / (2 * 0.85);
  const a0 = 1 + alpha / gain;
  const b0 = (1 + alpha * gain) / a0;
  const b1 = (-2 * Math.cos(omega)) / a0;
  const b2 = (1 - alpha * gain) / a0;
  const a2 = (1 - alpha / gain) / a0;
  let z1 = 0,
    z2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const input = samples[i];
    const output = b0 * input + z1;
    z1 = b1 * (input - output) + z2;
    z2 = b2 * input - a2 * output;
    samples[i] = output;
  }
}

// Approximate a dense late field with filtered noise driven by the hull's
// smoothed energy. No short delay line recirculates a pitched resonance.
function reverberate(samples: Float32Array, dryLength: number, rate: number, decay: number) {
  const attack = 1 - Math.exp(-1 / (0.024 * rate));
  const release = Math.exp(-Math.log(1e6) / (decay * rate));
  const damping = 1 - Math.exp((-2 * Math.PI * 780) / rate);
  const highPass = 1 - Math.exp((-2 * Math.PI * 95) / rate);
  const noiseGain = Math.sqrt((3 * (2 - damping)) / damping);
  const preDelay = Math.round(0.018 * rate);
  const dry = samples.slice(0, dryLength);
  let energy = 0;
  let diffuse = 0;
  let bass = 0;
  for (let i = 0; i < samples.length; i++) {
    const input = dry[i - preDelay] ?? 0;
    const power = input * input;
    energy = power > energy ? energy + attack * (power - energy) : energy * release;
    diffuse += damping * (Math.random() * 2 - 1 - diffuse);
    bass += highPass * (diffuse - bass);
    const fade = Math.min(1, (samples.length - 1 - i) / (rate * 0.015));
    const wet = 0.45 * Math.sqrt(energy) * noiseGain * (diffuse - bass) * fade;
    samples[i] = 0.76 * Math.tanh(samples[i] + wet);
  }
}

// Delay times are in playback seconds, so both octave settings get the same echo.
function addEcho(context: AudioContext, source: AudioBuffer, speed: number) {
  const dry = source.getChannelData(0);
  const rate = context.sampleRate * speed;
  const first = Math.round(0.145 * rate);
  const second = Math.round(0.325 * rate);
  const result = context.createBuffer(1, dry.length + second, context.sampleRate);
  const out = result.getChannelData(0);
  out.set(dry);
  const damping = 1 - Math.exp((-2 * Math.PI * 850) / rate);
  let dark = 0;
  for (let i = 0; i < dry.length; i++) {
    dark += damping * (dry[i] - dark);
    out[i + first] += 0.24 * dark;
    out[i + second] += 0.1 * dark;
  }
  return result;
}

type Projectile = "beam" | "bolt" | "missiles" | "incoming";

function synthPlayerWeapon(context: AudioContext, kind: "bolt" | "missiles") {
  const cannon = kind === "bolt";
  const duration = cannon ? 0.105 : 0.54;
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(duration * rate), rate);
  const samples = buffer.getChannelData(0);
  let phase = 0,
    exhaust = 0,
    held = 0,
    nextLatch = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const u = t / duration;
    if (i >= nextLatch) {
      held = Math.round((2 * Math.random() - 1) * 15) / 15;
      nextLatch += rate / 8000;
    }
    if (cannon) {
      phase += (2 * Math.PI * (105 + 180 * Math.exp(-100 * t))) / rate;
      const report = 0.23 * Math.sin(phase) * Math.exp(-38 * t);
      const crack = 0.28 * held * Math.exp(-90 * t);
      samples[i] = (report + crack) * Math.min(1, t / 0.0015, (duration - t) / 0.009);
    } else {
      // The exhaust brightens and the turbine rises under the rushing noise.
      exhaust += (1 - Math.exp((-2 * Math.PI * (450 + 2200 * u)) / rate)) * (held - exhaust);
      phase += (2 * Math.PI * (145 + 680 * u)) / rate;
      const turbine = 0.055 * (Math.sin(phase) + 0.3 * Math.sin(2 * phase));
      const envelope = Math.min(1, t / 0.035) * (1 - u * u) ** 2;
      samples[i] = envelope * (0.28 * exhaust + turbine);
    }
  }
  return buffer;
}

function synthProjectile(context: AudioContext, kind: Projectile) {
  if (kind === "bolt" || kind === "missiles") return synthPlayerWeapon(context, kind);
  const start = kind === "beam" ? 1650 : 390,
    end = kind === "beam" ? 520 : 1180;
  const seconds = kind === "beam" ? 0.14 : 0.21,
    gain = 0.14;
  const buffer = context.createBuffer(1, Math.ceil(seconds * context.sampleRate), context.sampleRate);
  const samples = buffer.getChannelData(0);
  let phase = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / context.sampleRate;
    const progress = i / (samples.length - 1);
    const frequency = start * (end / start) ** progress;
    phase += (2 * Math.PI * frequency) / context.sampleRate;
    const tone = Math.sin(phase) + 0.22 * Math.sin(3 * phase);
    const crushed = Math.round(tone * 20) / 20;
    samples[i] = gain * Math.min(t / 0.003, 1) * (1 - progress) ** 2 * crushed;
  }
  return buffer;
}

// Contours adapted from the numbered sound test. One buffer per cue and
// sample rate, generated on first use through the existing sound switch.
const cueProfiles = {
  lock: { start: 880, end: 1320, seconds: 0.095, gain: 0.13, steps: 2, grit: 0 },
  pickup: { start: 480, end: 960, seconds: 0.34, gain: 0.14, steps: 4, grit: 0 },
  charge: { start: 190, end: 820, seconds: 0.61, gain: 0.15, steps: 0, grit: 0.13 },
  wingCrack: { start: 740, end: 210, seconds: 0.19, gain: 0.28, steps: 0, grit: 0.73 },
  wingBreach: { start: 460, end: 145, seconds: 0.32, gain: 0.29, steps: 3, grit: 0.54 },
  coreRupture: { start: 330, end: 85, seconds: 0.49, gain: 0.3, steps: 0, grit: 0.38 },
  playerHit: { start: 240, end: 95, seconds: 0.17, gain: 0.24, steps: 0, grit: 0.58 },
  /** An extra life: a bright climb of five notes. */
  extend: { start: 660, end: 1320, seconds: 0.5, gain: 0.16, steps: 5, grit: 0 },
  /** The automatic shield spending a reserve drone: a clean rise, unlike any hit. */
  shield: { start: 320, end: 1280, seconds: 0.42, gain: 0.22, steps: 0, grit: 0.1 },
  /** A life lost: longer, lower and louder than a hit that costs nothing. */
  playerDown: { start: 300, end: 55, seconds: 0.6, gain: 0.32, steps: 0, grit: 0.7 },
} as const;

type Growl = "wardenGrowl" | "superGrowl";
export type Cue = keyof typeof cueProfiles | Growl;

function growl(context: AudioContext, deep: boolean) {
  const rate = context.sampleRate;
  const duration = deep ? 1.18 : 0.62;
  const buffer = context.createBuffer(1, Math.ceil(rate * duration), rate);
  const samples = buffer.getChannelData(0);
  let phase = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate,
      u = t / duration;
    const pitch = (deep ? 62 : 102) * (1.16 - 0.45 * u + 0.06 * Math.sin(39 * t));
    phase += (2 * Math.PI * pitch) / rate;
    const throat =
      Math.sin(phase + 1.8 * Math.sin(phase * 0.52)) + 0.55 * Math.sin(3 * phase) + 0.29 * Math.sin(5 * phase);
    const rasp = 0.66 + 0.34 * Math.sin(t * (deep ? 108 : 149));
    samples[i] = 0.25 * Math.tanh(1.6 * throat) * rasp * Math.min(1, t / 0.045) * (1 - u) ** 0.8;
  }
  return buffer;
}

function synthCue(context: AudioContext, kind: Cue) {
  if (kind === "wardenGrowl" || kind === "superGrowl") return growl(context, kind === "superGrowl");
  return bufferOf(context, cueSamples(context.sampleRate, kind));
}

function bufferOf(context: AudioContext, samples: Float32Array<ArrayBuffer>) {
  const buffer = context.createBuffer(1, samples.length, context.sampleRate);
  buffer.copyToChannel(samples, 0);
  return buffer;
}

/** One cue's sound at `rate` samples a second. `random` gives its grit. */
export function cueSamples(rate: number, kind: Exclude<Cue, Growl>, random: () => number = Math.random) {
  const { start, end, seconds, gain, steps, grit } = cueProfiles[kind];
  const samples = new Float32Array(Math.ceil(seconds * rate));
  let phase = 0,
    noise = 0,
    nextLatch = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const u = i / (samples.length - 1);
    const bend = steps ? Math.min(steps - 1, Math.floor(u * steps)) / (steps - 1) : u;
    phase += (2 * Math.PI * start * (end / start) ** bend) / rate;
    if (i >= nextLatch) {
      noise = random() * 2 - 1;
      nextLatch += rate / 5500;
    }
    const tone = Math.sin(phase) + 0.2 * Math.sin(phase * 3);
    const body = kind === "charge" ? 0.35 + 0.65 * u : (1 - u) ** 0.75;
    const edge = Math.min(1, t / 0.005, (seconds - t) / 0.022);
    samples[i] = gain * edge * body * ((Math.round(22 * tone) / 22) * (1 - grit) + grit * noise);
  }
  return samples;
}

/**
 * The super bomb's sound, as intense as its light (Edward, 2026-12-27): a crack, a blast whose driven
 * overtones carry on speakers that play no bass, as the iPad's, and a roar that outlasts the light.
 */
const bombSound = {
  seconds: 2.2,
  peak: 0.95,
  crack: { seconds: 0.06, gain: 0.9 },
  blast: { seconds: 0.9, start: 120, end: 34, drive: 3.2, overtone: 0.6, gain: 0.85 },
  roar: { start: 2400, end: 180, gain: 1.5, fade: 2 },
  /** Everything else drops to this level under it, holds there, and comes back. */
  duck: { level: 0.2, attack: 0.02, hold: 0.9, release: 0.8 },
};
const edgeSeconds = { attack: 0.002, release: 0.05 };

/** The super bomb at `rate` samples a second, scaled to its peak. `random` gives its noise. */
export function bombSamples(rate: number, random: () => number = Math.random) {
  const { seconds, peak, crack, blast, roar } = bombSound;
  const samples = new Float32Array(Math.ceil(seconds * rate));
  let phase = 0,
    rumble = 0,
    loudest = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const u = i / (samples.length - 1);
    const noise = random() * 2 - 1;
    const snap = t < crack.seconds ? crack.gain * noise * (1 - t / crack.seconds) : 0;
    const fall = Math.min(1, t / blast.seconds);
    phase += (2 * Math.PI * blast.start * (blast.end / blast.start) ** fall) / rate;
    // The fourth and fifth harmonics stay above 180 Hz while the note itself falls out of a small speaker's reach.
    const driven = Math.tanh(blast.drive * (Math.sin(phase) + blast.overtone * Math.sin(4 * phase + Math.sin(phase))));
    const boom = blast.gain * driven * (1 - fall) ** 0.6;
    const cutoff = roar.start * (roar.end / roar.start) ** u;
    rumble += (1 - Math.exp((-2 * Math.PI * cutoff) / rate)) * (noise - rumble);
    const edge = Math.min(1, t / edgeSeconds.attack, ((1 - u) * seconds) / edgeSeconds.release);
    samples[i] = edge * (snap + boom + roar.gain * rumble * (1 - u) ** roar.fade);
    loudest = Math.max(loudest, Math.abs(samples[i]));
  }
  if (loudest > 0) for (let i = 0; i < samples.length; i++) samples[i] *= peak / loudest;
  return samples;
}

function duck(context: AudioContext, gain: AudioParam, { level, attack, hold, release }: Duck) {
  const now = context.currentTime;
  // Another can start while the last is still coming back, so the fall starts from where it is.
  const from = gain.value;
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(from, now);
  gain.linearRampToValueAtTime(level, now + attack);
  gain.setValueAtTime(level, now + attack + hold);
  gain.linearRampToValueAtTime(1, now + attack + hold + release);
}

export class CombatAudio {
  private options = new URLSearchParams(location.search);
  private projectileBuffers = new Map<Projectile, AudioBuffer>();
  private cues = new Map<Cue, AudioBuffer>();
  private context?: AudioContext;
  private buffers = new Map<Hull, AudioBuffer>();
  private enabled = true;
  /** What the player last chose on this page, which holds even where it could not be saved. */
  private chosen?: boolean;
  private output?: GainNode;
  /** Every sound but the super bomb passes through here, so they all drop under it. */
  private mix?: GainNode;
  /** Every sound but the music and the super bomb, at the level the Effects option sets. It feeds the mix. */
  private effects?: GainNode;
  /** The super bomb at that same level. It goes to the output, past the mix that drops under it. */
  private bombLevel?: GainNode;
  /** The fighter's weapons and the explosions, which also drop under a hit on the fighter. It feeds the effects. */
  private battle?: GainNode;
  private bombBuffer?: AudioBuffer;
  private clips?: CombatClips;
  private lastEnemyHit: Record<EnemyHitSize, number> = { small: -Infinity, large: -Infinity };
  private voices?: VoicePlayer;
  /** The music's level, which the Sound slider sets. It feeds `musicPause`. */
  private musicLevel?: GainNode;
  /** The music drops here under a hit on the fighter. It feeds the mix, so the super bomb drops it too. */
  private musicDip?: GainNode;
  /** The music drops here while the flight is paused. It feeds `musicDip`. */
  private musicPause?: GainNode;
  private musicQuiet = false;
  private musicPlayer?: MusicPlayer;
  /** Brings the page's sound button and the player into line after sound is switched on or off. */
  private switched?: () => void;

  attach(button: HTMLButtonElement) {
    this.enabled = this.chosen ?? readSaved(browserStorage(), saveKeys.muted) !== "true";

    const sync = () => {
      const playing = this.enabled && this.context?.state === "running";
      button.textContent = !this.enabled ? "Sound off" : playing ? "Sound on" : "Enable sound";
      button.setAttribute("aria-pressed", String(playing));
      if (!playing) this.voices?.cancelWaiting();
      if (this.output) this.output.gain.value = Number(this.enabled);
    };
    let primed = false;
    const stateChanged = () => {
      if (this.context?.state !== "running") primed = false;
      sync();
    };
    const unlock = (fromGesture: boolean) => {
      if (!this.enabled) return;
      try {
        if (!this.context) {
          this.context = new AudioContext();
          this.output = this.context.createGain();
          this.output.connect(this.context.destination);
          this.mix = this.context.createGain();
          this.mix.connect(this.output);
          this.effects = this.context.createGain();
          this.effects.connect(this.mix);
          this.bombLevel = this.context.createGain();
          this.bombLevel.connect(this.output);
          this.battle = this.context.createGain();
          this.battle.connect(this.effects);
          this.musicDip = this.context.createGain();
          this.musicDip.connect(this.mix);
          this.musicLevel = this.context.createGain();
          this.musicPause = this.context.createGain();
          this.musicPause.connect(this.musicDip);
          this.musicLevel.connect(this.musicPause);
          this.levels();
        }
        const context = this.context;
        this.voices ??= new VoicePlayer(context, this.effects!);
        void this.voices.preload();
        this.clips ??= new CombatClips(context);
        void this.clips.preload();
        this.musicPlayer ??= new MusicPlayer(context, this.musicLevel!);
        void this.musicPlayer.preload();
        context.onstatechange = stateChanged;
        if (context.state !== "running") void context.resume().then(sync, sync);
        if (fromGesture && (!primed || context.state !== "running")) {
          // Start a silent source inside the input handler, before the first game tick.
          const source = context.createBufferSource();
          source.buffer = context.createBuffer(1, 1, context.sampleRate);
          source.connect(this.output!);
          source.onended = () => source.disconnect();
          source.start();
          primed = true;
        }
      } catch {
        /* Retry on the next interaction. */
      }
      sync();
    };
    const gesture = (event: Event) => {
      if (event.target !== button && (!primed || this.context?.state !== "running")) unlock(true);
    };
    button.onclick = () => {
      if (this.enabled && this.context?.state !== "running") {
        unlock(true);
        return;
      }
      this.setSound(!this.enabled);
    };
    this.switched = () => {
      sync();
      unlock(true);
    };
    sync();
    unlock(false);
    const inputs = ["pointerdown", "pointerup", "touchend", "click", "keydown"];
    for (const input of inputs) window.addEventListener(input, gesture, true);
    return () => {
      button.onclick = null;
      this.switched = undefined;
      if (this.context) this.context.onstatechange = null;
      for (const input of inputs) window.removeEventListener(input, gesture, true);
    };
  }

  /** Whether the player has sound switched on, heard yet or not. */
  soundOn() {
    return this.enabled;
  }

  /** Switches sound on or off and remembers it; reports whether it could be saved. */
  setSound(on: boolean) {
    this.enabled = this.chosen = on;
    const saved = writeSaved(browserStorage(), saveKeys.muted, String(!on));
    this.switched?.();
    return saved;
  }

  /** Whether sound is switched on but the browser is still waiting for a tap or a key before it plays any. */
  locked() {
    return this.enabled && this.context?.state !== "running";
  }

  projectile(kind: Projectile) {
    const context = this.context;
    if (!this.enabled || context?.state !== "running") return;
    const cannon = kind === "bolt" ? this.clips?.next("cannon") : undefined;
    if (cannon) {
      const speed = 1 + cannonClip.pitchSpread * (Math.random() * 2 - 1);
      this.playBuffer(context, cannon, speed, this.battle, cannonClip.gain);
      return;
    }
    // Everything below is made on the spot, the cannon too until its files have loaded.
    let buffer = this.projectileBuffers.get(kind);
    if (!buffer) {
      buffer = synthProjectile(context, kind);
      this.projectileBuffers.set(kind, buffer);
    }
    if (kind === "incoming") {
      this.playBuffer(context, buffer, 1, this.effects, enemyFireGain * soundLevels.enemyFireShare);
    } else this.playBuffer(context, buffer, 1, this.battle);
  }

  cue(kind: Cue) {
    const context = this.context;
    if (!this.enabled || context?.state !== "running") return;
    if (isFighterHit(kind)) {
      duck(context, this.battle!.gain, fighterHitDucks[kind]);
      duck(context, this.musicDip!.gain, musicRules.hitDuck);
    }
    if (kind === "playerHit" || kind === "playerDown") {
      const { sound, gain } = fighterHitClips[kind];
      const clip = this.clips?.next(sound);
      if (clip) {
        this.playBuffer(context, clip, 1, this.effects, gain * soundLevels.fighterHitShare);
        return;
      }
    }
    // Made on the spot: every other cue, and those two until their files have loaded.
    let buffer = this.cues.get(kind);
    if (!buffer) {
      buffer = synthCue(context, kind);
      this.cues.set(kind, buffer);
    }
    if (isFighterHit(kind)) {
      this.playBuffer(context, buffer, 1, this.effects, fighterHitGains[kind] * soundLevels.fighterHitShare);
    } else this.playBuffer(context, buffer, 1);
  }

  /** A shot landing on an enemy that survives it. Hits too close after the last on that size make no sound. */
  enemyHit(size: EnemyHitSize) {
    const context = this.context;
    if (!this.enabled || context?.state !== "running") return;
    if (context.currentTime - this.lastEnemyHit[size] < enemyHitSound.everySeconds) return;
    const clip = this.clips?.next(`hit-${size}`);
    if (!clip) return;
    this.lastEnemyHit[size] = context.currentTime;
    const speed = 1 + enemyHitSound.pitchSpread * (Math.random() * 2 - 1);
    this.playBuffer(context, clip, speed, this.battle, enemyHitSound.gains[size] * soundLevels.enemyHitShare);
  }

  voice(line: VoiceLine) {
    if (!this.enabled || this.context?.state !== "running") return;
    this.voices?.say(line);
  }

  explosion(hull: Hull, size: ExplosionSize = hullSizes[hull]) {
    const context = this.context;
    if (!this.enabled || context?.state !== "running") return;
    const clip = this.clips?.next(`explosion-${size}`);
    if (clip) {
      const { gains, pitchSpread } = explosionSound;
      const turned = 1 + pitchSpread * (Math.random() * 2 - 1);
      this.playBuffer(context, clip, turned, this.battle, gains[size] * soundLevels.explosionShare);
      return;
    }
    // Made on the spot until the files have loaded.
    const pitch = this.options.get("pitch");
    const rates: Record<string, number> = { "0": 1, "-12": 0.5, "-24": 0.25 };
    const speed = pitch !== null && Object.hasOwn(rates, pitch) ? rates[pitch] : hull === "carrier" ? 0.25 : 0.5;
    let buffer = this.buffers.get(hull);
    if (!buffer) {
      buffer = synth(context, hull);
      if (this.options.get("echo") !== "off") buffer = addEcho(context, buffer, speed);
      this.buffers.set(hull, buffer);
    }
    const turned = speed * (hull === "scout" ? 0.94 + Math.random() * 0.12 : 1);
    this.playBuffer(context, buffer, turned, this.battle, soundLevels.explosionShare);
  }

  /** Puts the music and the other sounds at the levels now set. `music` calls it every frame of a flight. */
  levels() {
    if (!this.context) return;
    this.musicLevel!.gain.value = musicRules.gain * soundLevels.musicShare * soundLevels.musicMaster;
    this.effects!.gain.value = soundLevels.effectsMaster;
    this.bombLevel!.gain.value = soundLevels.effectsMaster;
  }

  /** What the music should be doing now. The flight calls this every frame; a change lands on the next bar. */
  music(mood: MusicMood) {
    if (this.context?.state !== "running" || !this.musicPlayer) return;
    this.levels();
    this.musicPlayer.play(mood);
  }

  /** Lets the music play on quieter while a flight is paused. Call it as often as wanted: only a change does anything. */
  quietMusic(quiet: boolean) {
    if (!this.context || quiet === this.musicQuiet) return;
    this.musicQuiet = quiet;
    const { level, seconds } = musicRules.paused;
    const { gain } = this.musicPause!;
    const now = this.context.currentTime;
    const from = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(from, now);
    gain.linearRampToValueAtTime(quiet ? level : 1, now + seconds);
  }

  /** The super bomb. It goes past the mix while everything else ducks under it. */
  bomb() {
    const context = this.context;
    if (!this.enabled || context?.state !== "running") return;
    this.bombBuffer ??= bufferOf(context, bombSamples(context.sampleRate));
    duck(context, this.mix!.gain, bombSound.duck);
    this.playBuffer(context, this.bombBuffer, 1, this.bombLevel);
  }

  private playBuffer(context: AudioContext, buffer: AudioBuffer, speed: number, into = this.effects, level = 1) {
    const hit = context.createBufferSource();
    const volume = context.createGain();
    volume.gain.value = level;
    hit.buffer = buffer;
    hit.playbackRate.value = speed;
    hit.connect(volume).connect(into!);
    hit.onended = () => {
      hit.disconnect();
      volume.disconnect();
    };
    hit.start();
  }
}
