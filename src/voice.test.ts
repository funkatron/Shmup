/// <reference types="vite/client" />
import { afterEach, describe, expect, it, vi } from "vitest";
import { formationVoice, VoicePlayer, voiceLines, type VoiceLine } from "./voice";

// A stand-in for the browser's audio graph: records which clips start and stop.
function fakeAudio() {
  const started: { clip: string; stopped: boolean }[] = [];
  const node = () => ({ connect: (next: unknown) => next, disconnect() {} });
  const context = {
    decodeAudioData: async (data: ArrayBuffer) => ({ name: new TextDecoder().decode(data) }),
    createGain: () => ({ ...node(), gain: { value: 1 } }),
    createBufferSource() {
      const record = { clip: "", stopped: false };
      return {
        ...node(),
        buffer: undefined as { name: string } | undefined,
        onended: null,
        start() { record.clip = this.buffer!.name; started.push(record); },
        stop() { record.stopped = true; },
      };
    },
  };
  return { context: context as unknown as BaseAudioContext, output: node() as unknown as AudioNode, started };
}

// Serves each clip's own file name as its bytes, so a played clip can be identified.
const loadByName = async (url: string) => new TextEncoder().encode(url.split("/").pop()!).buffer as ArrayBuffer;

// The clip files that exist on disk, as Vite will bundle them.
const clipFiles = Object.keys(import.meta.glob("./voice/*.mp3"));

afterEach(() => vi.restoreAllMocks());

describe("cockpit voice", () => {
  it("plays the requested clip once the clips have loaded", async () => {
    const audio = fakeAudio();
    const voice = new VoicePlayer(audio.context, audio.output, loadByName);
    expect(voice.say("lock")).toBe(false);
    await voice.preload();
    expect(voice.say("lock")).toBe(true);
    expect(audio.started.map(entry => entry.clip)).toEqual(["lock.mp3"]);
  });

  it("cuts off a line still playing when the next one starts", async () => {
    const audio = fakeAudio();
    const voice = new VoicePlayer(audio.context, audio.output, loadByName);
    await voice.preload();
    voice.say("ahead");
    voice.say("spread");
    expect(audio.started.map(entry => [entry.clip, entry.stopped])).toEqual([["ahead.mp3", true], ["spread.mp3", false]]);
  });

  it("skips a clip that failed to load and loads it on the next preload", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const audio = fakeAudio();
    let offline = true;
    const voice = new VoicePlayer(audio.context, audio.output, url => offline ? Promise.reject(new Error("offline")) : loadByName(url));
    await voice.preload();
    expect(voice.say("lock")).toBe(false);
    expect(warn).toHaveBeenCalled();
    offline = false;
    await voice.preload();
    expect(voice.say("lock")).toBe(true);
  });

  it("has a clip file for the lock call and every formation", () => {
    const lines: VoiceLine[] = ["lock", ...Object.values(formationVoice)];
    for (const line of lines) {
      expect(voiceLines).toContain(line);
      expect(clipFiles).toContain(`./voice/${line}.mp3`);
    }
  });
});
