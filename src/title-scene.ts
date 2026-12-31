// The title: what the game's bare address opens. It draws the picture and menu of src/title-art.ts and the
// weapons of src/title-weapons.ts, moves through the menu by controller, keys or taps, and starts the flight.
import Phaser from "phaser";
import { beam, prepareTraces } from "./beam";
import { combatAudio } from "./game-audio";
import { HeldKeys } from "./held-keys";
import { readHighScore } from "./high-score";
import { keyBelongsToPage } from "./keyboard";
import { menuHeld, menuKeys, newMenuInput, stepMenu, stepMenuInput } from "./menu";
import { playfieldHeight, playfieldWidth } from "./resolution";
import { controlsVisible } from "./restoration";
import { fixedSteps, simStepMs } from "./rules";
import { browserStorage } from "./save";
import { sceneKeys } from "./start-mode";
import {
  titleBackdrop,
  titleCallouts,
  titleFighter,
  titleGround,
  titleMenuRows,
  titleMenuStrokes,
  titleRowAt,
  titleShip,
  titleTexts,
  titleTurn,
  titleZoom,
  type TitleState,
  type TitleStroke,
  type TitleText,
} from "./title-art";
import { TitleWeapons } from "./title-weapons";
import { textLines } from "./vector-font";

const glowAlpha = 0.22;
const deckClasses = { onTitle: "on-title", hidden: "controls-hidden" };

export class TitleScene extends Phaser.Scene {
  private keys = new HeldKeys();
  private menuInput = newMenuInput();
  /** The ground's moving lines, the fire behind the fighter, the flashes over it, and the words over everything. */
  private ground!: Phaser.GameObjects.Graphics;
  private fire!: Phaser.GameObjects.Graphics;
  private flashes!: Phaser.GameObjects.Graphics;
  private words!: Phaser.GameObjects.Graphics;
  private weapons!: TitleWeapons;
  private remainderMs = 0;
  /** Seconds of the title shown so far, which the picture moves by. */
  private seconds = 0;
  private high = 0;
  private index = 0;
  /** Where a finger or the mouse went down since the last frame, in playfield pixels. */
  private tap?: { x: number; y: number };

  constructor() {
    super(sceneKeys.title);
  }

  create() {
    // The canvas is a whole multiple of the playfield; zoom so title coordinates stay 360 × 480.
    this.cameras.main.setZoom(this.scale.width / playfieldWidth).centerOn(playfieldWidth / 2, playfieldHeight / 2);
    this.menuInput = newMenuInput();
    this.seconds = 0;
    this.remainderMs = 0;
    this.index = 0;
    this.tap = undefined;
    this.keys.clear();
    this.high = readHighScore(browserStorage());
    this.listen();
    this.buildPicture();
  }

  /** The layers, back to front. The weapons fly in the flight's own pixels, shown larger about the fighter. */
  private buildPicture() {
    prepareTraces(this);
    drawStrokes(this.add.graphics(), titleBackdrop());
    this.ground = this.add.graphics();
    const closeUp = () =>
      this.add.container(titleShip.x * (1 - titleZoom), titleShip.y * (1 - titleZoom)).setScale(titleZoom);
    const under = closeUp();
    drawStrokes(this.add.graphics(), titleFighter);
    const over = closeUp();
    this.words = this.add.graphics();
    const placed = (layer: Phaser.GameObjects.Container, key: string) => (x: number, y: number) => {
      const image = beam(this, x, y, key);
      layer.add(image);
      return image;
    };
    this.fire = this.add.graphics();
    under.add(this.fire);
    this.weapons = new TitleWeapons({
      addInk: () => {
        const ink = this.add.graphics();
        under.add(ink);
        return ink;
      },
      addMissile: placed(under, "missile"),
      addDrone: placed(over, "double"),
    });
    for (const { x, y } of this.weapons.pods) placed(over, "wing-pod")(x, y);
    this.flashes = this.add.graphics();
    over.add(this.flashes);
  }

  update(_time: number, delta: number) {
    const pads = navigator.getGamepads?.() ?? [];
    const pad = Array.from(pads).find((controller) => controller?.connected);
    // As in a flight, a controller hides the touch deck.
    deck().classList.toggle(deckClasses.hidden, !controlsVisible(Boolean(pad)));
    // The flight's own fixed steps, so the weapons move here exactly as they do there.
    const { steps, remainderMs } = fixedSteps(delta, this.remainderMs);
    this.remainderMs = remainderMs;
    for (let i = 0; i < steps; i++) {
      this.weapons.step(simStepMs / 1000, titleTurn(this.seconds));
      this.seconds += simStepMs / 1000;
    }
    const press = stepMenuInput(this.menuInput, menuHeld(pad, this.keys.codes()), delta / 1000);
    this.keys.endFrame();
    const tapped = this.tap && titleRowAt(this.tap.x, this.tap.y);
    this.tap = undefined;
    if (tapped !== undefined) this.index = tapped;
    // A tap on a row chooses it, as the button does on the row in focus.
    const step = stepMenu(titleMenuRows, this.index, { ...press, confirm: press.confirm || tapped !== undefined });
    this.index = step.index;
    // Options and Test have no screens yet (M3 pieces 6 and 7), so choosing them does nothing.
    if (step.events.some((event) => event.kind === "choose" && event.id === "start")) {
      this.scene.start(sceneKeys.flight);
      return;
    }
    this.draw({ high: this.high, index: this.index, soundLocked: combatAudio.locked() });
  }

  private draw(state: TitleState) {
    for (const layer of [this.ground, this.fire, this.flashes, this.words]) layer.clear();
    drawStrokes(this.ground, titleGround(this.seconds));
    this.weapons.draw(this.fire, this.flashes, this.time.now);
    const strokes = [...titleCallouts(this.seconds), ...titleMenuStrokes(state)];
    drawStrokes(this.words, strokes, titleTexts(state, this.seconds));
  }

  /** Follows the keys and taps, and lets the sound button and any gesture unlock the sound, until the title closes. */
  private listen() {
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
        // A key held since the last screen goes on repeating, and must not choose here.
        if (!event.repeat) this.keys.down(event.code);
      },
      { signal },
    );
    window.addEventListener("keyup", (event) => this.keys.up(event.code), { signal });
    window.addEventListener("blur", () => this.keys.clear(), { signal });
    const { canvas } = this.game;
    canvas.addEventListener(
      "pointerdown",
      ({ clientX, clientY, button }) => {
        // A finger or the main mouse button.
        if (button !== 0) return;
        const box = canvas.getBoundingClientRect();
        this.tap = {
          x: ((clientX - box.left) / box.width) * playfieldWidth,
          y: ((clientY - box.top) / box.height) * playfieldHeight,
        };
      },
      { signal },
    );
    deck().classList.add(deckClasses.onTitle);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      listeners.abort();
      detachAudio();
      deck().classList.remove(deckClasses.onTitle);
    });
  }
}

const deck = () => document.getElementById("deck")!;

/** Draws every line's glow and then every line, so no glow dims a line beside it. */
function drawStrokes(graphics: Phaser.GameObjects.Graphics, strokes: readonly TitleStroke[], texts: TitleText[] = []) {
  const lines = [
    ...strokes.map((stroke) => ({ ink: stroke, points: stroke.points })),
    // Whole lines, not single strokes, or the corners of the large letters show gaps.
    ...texts.flatMap((text) => textLines(text.text, text).map((points) => ({ ink: text, points }))),
  ];
  const trace = (points: number[], width: number, color: number, alpha: number) => {
    graphics.lineStyle(width, color, alpha);
    graphics.beginPath();
    graphics.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) graphics.lineTo(points[i], points[i + 1]);
    graphics.strokePath();
  };
  for (const { ink, points } of lines) if (ink.glow) trace(points, ink.glow, ink.color, glowAlpha);
  for (const { ink, points } of lines) trace(points, ink.width, ink.color, ink.opacity);
}
