import { describe, expect, it } from "vitest";
import { fullScreenControl, type FullScreenDocument } from "./full-screen";

/** A document whose full-screen calls record themselves, standard or webkit-prefixed. */
function fakeDocument(api: "standard" | "webkit" | "none", refuse = false) {
  const calls: string[] = [];
  const page = {} as Element;
  const doc: FullScreenDocument = { documentElement: {} };
  if (api === "standard") {
    doc.fullscreenEnabled = true;
    doc.fullscreenElement = null;
    doc.documentElement.requestFullscreen = async () => {
      calls.push("request");
      if (refuse) throw new TypeError("Permissions check failed");
      doc.fullscreenElement = page;
    };
    doc.exitFullscreen = async () => {
      calls.push("exit");
      doc.fullscreenElement = null;
    };
  }
  if (api === "webkit") {
    doc.webkitFullscreenEnabled = true;
    doc.webkitFullscreenElement = null;
    doc.documentElement.webkitRequestFullscreen = () => {
      calls.push("webkitRequest");
      doc.webkitFullscreenElement = page;
    };
    doc.webkitExitFullscreen = () => {
      calls.push("webkitExit");
      doc.webkitFullscreenElement = null;
    };
  }
  return { doc, calls };
}

describe("fullScreenControl", () => {
  it.each([
    ["standard", ["request", "exit"]],
    ["webkit", ["webkitRequest", "webkitExit"]],
  ] as const)("enters and leaves full screen with the %s API", async (api, expected) => {
    const { doc, calls } = fakeDocument(api);
    const control = fullScreenControl(doc);
    expect(control.supported).toBe(true);
    expect(await control.toggle()).toBe(true);
    expect(control.active()).toBe(true);
    expect(await control.toggle()).toBe(true);
    expect(control.active()).toBe(false);
    expect(calls).toEqual(expected);
  });

  it("is unsupported where the browser has no full-screen API, as on iPhone", () => {
    expect(fullScreenControl(fakeDocument("none").doc).supported).toBe(false);
  });

  it("is unsupported where full screen is turned off, even with the calls present", () => {
    const { doc } = fakeDocument("standard");
    doc.fullscreenEnabled = false;
    expect(fullScreenControl(doc).supported).toBe(false);
  });

  it("stays as it was when the browser refuses", async () => {
    const { doc } = fakeDocument("standard", true);
    const control = fullScreenControl(doc);
    expect(await control.toggle()).toBe(false);
    expect(control.active()).toBe(false);
  });
});
