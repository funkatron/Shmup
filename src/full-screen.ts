// The Full screen button (Edward, 2026-12-19): the page takes the whole screen, the header hides,
// and the playfield grows to fill the space above the touch deck. Small Pause and Exit buttons float
// in the corner while it lasts, so touch play can still pause. Safari on older iPadOS only has the webkit-prefixed calls; iPhone Safari
// has neither, so the button stays hidden there.

const strings = {
  enter: "Full screen",
  exit: "Exit full screen",
};
/** The class on the body while the page is full screen; the page's styles hide the header with it. */
export const fullScreenClass = "full-screen";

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

/** Adds the Full screen button to the header and the floating Exit button, if the browser can go full screen. */
export function mountFullScreen(doc: Document = document) {
  const control = fullScreenControl(doc as unknown as FullScreenDocument);
  if (!control.supported) return;
  const button = (id: string, text: string) =>
    Object.assign(doc.createElement("button"), { id, type: "button", textContent: text });
  const enter = button("full-screen", strings.enter);
  const exit = button("full-screen-exit", strings.exit);
  // Presses the header's Pause, which the game owns, and shows the same label.
  const headerPause = doc.getElementById("pause");
  const pause = button("full-screen-pause", headerPause?.textContent ?? "");
  const bar = Object.assign(doc.createElement("div"), { id: "full-screen-bar", hidden: true });
  bar.append(...(headerPause ? [pause] : []), exit);
  if (headerPause) {
    pause.addEventListener("click", () => headerPause.click());
    new MutationObserver(() => (pause.textContent = headerPause.textContent)).observe(headerPause, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }
  // After the existing header buttons, so they keep their places.
  (doc.querySelector("#tune-open") ?? doc.querySelector("#controls-toggle"))?.after(enter);
  doc.body.append(bar);
  const toggle = () => void control.toggle();
  enter.addEventListener("click", toggle);
  exit.addEventListener("click", toggle);
  const sync = () => {
    const full = control.active();
    const exitFocused = doc.activeElement === exit;
    doc.body.classList.toggle(fullScreenClass, full);
    bar.hidden = !full;
    // Space fires the cannon, so focus stays off the buttons: a focused button would take the key.
    // Tab reaches the Exit button, and Escape also leaves full screen.
    if (full && doc.activeElement === enter) enter.blur();
    // Leaving from the keyboard, focus returns to the button that undoes it.
    if (!full && exitFocused) enter.focus();
  };
  doc.addEventListener("fullscreenchange", sync);
  doc.addEventListener("webkitfullscreenchange", sync);
}
