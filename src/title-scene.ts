// The title: what the game's bare address opens. For now it shows the game's name and starts a flight; the
// title's own picture, its menu and its sound line come with M3 piece 5 (agents/m3-plan.md).
import Phaser from "phaser";
import { combatAudio } from "./game-audio";
import { HeldKeys } from "./held-keys";
import { keyBelongsToPage } from "./keyboard";
import { menuHeld, menuKeys, newMenuInput, stepMenuInput } from "./menu";
import { playfieldHeight, playfieldWidth } from "./resolution";
import { sceneKeys } from "./start-mode";
import { textSegments } from "./vector-font";

const strings = {
  title: "SURRENDER",
  start: "PRESS START",
};
const ink = { color: 0x79fff3, glow: { width: 5, alpha: 0.22 }, core: { width: 2, alpha: 1 } };
const layout = {
  title: { x: playfieldWidth / 2, y: 180, height: 36, align: "center" },
  start: { x: playfieldWidth / 2, y: 270, height: 12, align: "center" },
} as const;

export class TitleScene extends Phaser.Scene {
  private keys = new HeldKeys();
  private menuInput = newMenuInput();
  private tapped = false;

  constructor() {
    super(sceneKeys.title);
  }

  create() {
    // The canvas is a whole multiple of the playfield; zoom so title coordinates stay 360 × 480.
    this.cameras.main.setZoom(this.scale.width / playfieldWidth).centerOn(playfieldWidth / 2, playfieldHeight / 2);
    this.menuInput = newMenuInput();
    this.tapped = false;
    this.keys.clear();
    const detachAudio = combatAudio.attach(document.querySelector<HTMLButtonElement>("#sound")!);
    const listeners = new AbortController();
    const { signal } = listeners;
    const menuCodes: readonly string[] = [...menuKeys.confirm, ...menuKeys.back];
    window.addEventListener(
      "keydown",
      (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        // The same rule as in a flight: a focused page button keeps Space and Enter, and an open dialog every key.
        const focused = event.target instanceof HTMLElement ? event.target : undefined;
        const dialogOpen = Boolean(document.querySelector("dialog[open]"));
        if (keyBelongsToPage(focused?.tagName, Boolean(focused?.isContentEditable), event.code, dialogOpen)) return;
        // Space would otherwise scroll the page.
        if (menuCodes.includes(event.code)) event.preventDefault();
        this.keys.down(event.code);
      },
      { signal },
    );
    window.addEventListener("keyup", (event) => this.keys.up(event.code), { signal });
    window.addEventListener("blur", () => this.keys.clear(), { signal });
    this.game.canvas.addEventListener("pointerdown", () => (this.tapped = true), { signal });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      listeners.abort();
      detachAudio();
    });
    const graphics = this.add.graphics();
    const lines = [...textSegments(strings.title, layout.title), ...textSegments(strings.start, layout.start)];
    for (const stroke of [ink.glow, ink.core]) {
      graphics.lineStyle(stroke.width, ink.color, stroke.alpha);
      for (const [x1, y1, x2, y2] of lines) graphics.lineBetween(x1, y1, x2, y2);
    }
  }

  update(_time: number, delta: number) {
    const pads = navigator.getGamepads?.() ?? [];
    const pad = Array.from(pads).find((controller) => controller?.connected);
    const press = stepMenuInput(this.menuInput, menuHeld(pad, this.keys.codes()), delta / 1000);
    this.keys.endFrame();
    if (press.confirm || this.tapped) this.scene.start(sceneKeys.flight);
  }
}
