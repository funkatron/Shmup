// A three-finger tap anywhere on the page brings hidden touch controls back (Edward, 2026-12-19):
// with the deck hidden there is no button to press, and the playfield's own touches steer the ship.

/** Calls `onTap` each time a third finger touches down while two are already down. */
export function bindThreeFingerTap(target: EventTarget, onTap: () => void, signal: AbortSignal) {
  target.addEventListener(
    "touchstart",
    (event) => {
      if ((event as TouchEvent).touches?.length === 3) onTap();
    },
    { signal, passive: true },
  );
}
