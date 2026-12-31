// The keys held now, for a screen that reads them once a frame. A key tapped and let go between two frames
// would never be seen held, so it is kept until the frame that follows has read it.

export class HeldKeys {
  private held = new Set<string>();
  private tapped = new Set<string>();

  /** A key went down. `code` is a KeyboardEvent.code. */
  down(code: string) {
    this.held.add(code);
    this.tapped.add(code);
  }

  up(code: string) {
    this.held.delete(code);
  }

  /** The keys held now, with any that went down since the last frame. */
  codes(): ReadonlySet<string> {
    return new Set([...this.held, ...this.tapped]);
  }

  /** Call once the frame has read the keys. */
  endFrame() {
    this.tapped.clear();
  }

  clear() {
    this.held.clear();
    this.tapped.clear();
  }
}
