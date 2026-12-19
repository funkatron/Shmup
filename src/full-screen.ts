// The Full screen button in the touch deck's service row (Edward, 2026-12-19): the page takes the
// whole screen, without the browser's bars. Escape leaves, as does the same button, which reads
// "Exit full screen" while it lasts. Safari on older iPadOS only has the webkit-prefixed calls; iPhone Safari
// has neither, so the button stays hidden there.

const strings = {
  enter: "Full screen",
  exit: "Exit full screen",
};

/** The parts of the Fullscreen API the button uses, standard or webkit-prefixed. */
export type FullScreenDocument = {
  fullscreenEnabled?: boolean;
  webkitFullscreenEnabled?: boolean;
  fullscreenElement?: Element | null;
  webkitFullscreenElement?: Element | null;
  exitFullscreen?: () => Promise<void>;
  webkitExitFullscreen?: () => void;
  documentElement: { requestFullscreen?: () => Promise<void>; webkitRequestFullscreen?: () => void };
};

/** Full screen for the whole page, through whichever API the browser has. */
export function fullScreenControl(doc: FullScreenDocument) {
  const root = doc.documentElement;
  const supported = Boolean(
    (doc.fullscreenEnabled && root.requestFullscreen) || (doc.webkitFullscreenEnabled && root.webkitRequestFullscreen),
  );
  const active = () => Boolean(doc.fullscreenElement ?? doc.webkitFullscreenElement);
  /** Enters full screen, or leaves it. Resolves false if the browser refused. */
  async function toggle() {
    try {
      if (active()) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else doc.webkitExitFullscreen?.();
      } else if (doc.fullscreenEnabled && root.requestFullscreen) await root.requestFullscreen();
      else root.webkitRequestFullscreen?.();
      return true;
    } catch {
      // The browser refused, for example without a user gesture; the page stays as it was.
      return false;
    }
  }
  return { supported, active, toggle };
}

/** Adds the Full screen button to the deck's service row, if the browser can go full screen. */
export function mountFullScreen(doc: Document = document) {
  const control = fullScreenControl(doc as unknown as FullScreenDocument);
  if (!control.supported) return;
  const toggle = Object.assign(doc.createElement("button"), {
    id: "full-screen",
    type: "button",
    textContent: strings.enter,
  });
  // After the existing service buttons, so they keep their places.
  (doc.querySelector("#tune-open") ?? doc.querySelector("#controls-toggle"))?.after(toggle);
  toggle.addEventListener("click", () => {
    // Space fires the cannon, so focus leaves the button: a focused button would take the key.
    toggle.blur();
    void control.toggle();
  });
  const sync = () => {
    toggle.textContent = control.active() ? strings.exit : strings.enter;
  };
  doc.addEventListener("fullscreenchange", sync);
  doc.addEventListener("webkitfullscreenchange", sync);
}
