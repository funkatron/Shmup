// The title: what the game's bare address opens. It draws the picture and menu of src/title-art.ts and the
// weapons of src/title-weapons.ts, moves through the menu by controller, keys or taps, and starts the flight.
// The Options, Controls, Test and Practice screens open over it, with the fighter put away and the ground still
// moving.
import Phaser from "phaser";
import { beam, prepareTraces } from "./beam";
import { controlsLayout, controlsPicture, controlsRows, type ControlsKind } from "./controls-art";
import { combatAudio } from "./game-audio";
import { HeldKeys } from "./held-keys";
import { readHighScore } from "./high-score";
import { keyBelongsToPage } from "./keyboard";
import {
  menuHeld,
  menuKeys,
  newMenuInput,
  noPress,
  stepMenu,
  stepMenuInput,
  type MenuPress,
  type MenuRow,
} from "./menu";
import { menuTap } from "./menu-screen";
import { readOptions } from "./options";
import { changeOption, isOption, optionsLayout, optionsPicture, optionsRows } from "./options-screen";
import { playfieldHeight, playfieldWidth } from "./resolution";
import { controlsVisible } from "./restoration";
import { fixedSteps, simStepMs } from "./rules";
import { browserStorage, readSaved, saveKeys } from "./save";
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
  type ArtStroke,
  type ArtText,
} from "./title-art";
import {
  isToolPage,
  practiceHref,
  practiceLayout,
  practicePicture,
  practiceRows,
  practiceStart,
  stepPractice,
  testLayout,
  testPicture,
  testRows,
  toolPages,
} from "./test-menu";
import { TitleWeapons } from "./title-weapons";
import { tuneOpenUrl } from "./tune-panel";
import { textLines } from "./vector-font";

const glowAlpha = 0.22;
const deckClasses = { onTitle: "on-title", hidden: "controls-hidden" };

type ScreenId = "title" | "options" | "controls" | "test" | "practice";
/** Where going back leads, with that screen's row for this one in focus. */
const parents: Partial<Record<ScreenId, ScreenId>> = {
  options: "title",
  controls: "options",
  test: "title",
  practice: "test",
};
const layouts = { options: optionsLayout, controls: controlsLayout, test: testLayout, practice: practiceLayout };

export class TitleScene extends Phaser.Scene {
  private keys = new HeldKeys();
  private menuInput = newMenuInput();
  /** The ground's moving lines, the fire behind the fighter, the flashes over it, and the words over everything. */
  private ground!: Phaser.GameObjects.Graphics;
  private fire!: Phaser.GameObjects.Graphics;
  private flashes!: Phaser.GameObjects.Graphics;
  private words!: Phaser.GameObjects.Graphics;
  /** The fighter and its weapons, which only the title itself shows. */
  private fighter: (Phaser.GameObjects.Graphics | Phaser.GameObjects.Container)[] = [];
  private weapons!: TitleWeapons;
  private remainderMs = 0;
  /** Seconds of the title shown so far, which the picture moves by. */
  private seconds = 0;
  private high = 0;
  private screen: ScreenId = "title";
  private index = 0;
  /** The options now in use, kept here as well as saved, since saving can fail. */
  private options = readOptions(readSaved(browserStorage(), saveKeys.options));
  private unsaved = false;
  private practice = practiceStart;
  /** The controller's name while one is connected, and what was last used without one. */
  private padId?: string;
  private lastHand: Exclude<ControlsKind, "pad"> = window.matchMedia("(pointer: coarse)").matches ? "touch" : "keys";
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
    this.screen = "title";
    this.index = 0;
    this.unsaved = false;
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
    const hull = this.add.graphics();
    drawStrokes(hull, titleFighter);
    const over = closeUp();
    this.fighter = [under, hull, over];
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
    this.padId = pad?.id;
    this.takePress(press);
    this.draw();
  }

  private rows(): readonly MenuRow[] {
    if (this.screen === "options") return optionsRows(this.options, combatAudio.soundOn());
    if (this.screen === "practice") return practiceRows(this.practice);
    return { title: titleMenuRows, controls: controlsRows, test: testRows }[this.screen];
  }

  /** The row a tap since the last frame landed on, and the press it stands for. */
  private takeTap(): { index: number; press: MenuPress } | undefined {
    const { tap } = this;
    this.tap = undefined;
    if (!tap) return undefined;
    if (this.screen !== "title") return menuTap(this.rows(), layouts[this.screen], tap);
    const index = titleRowAt(tap.x, tap.y);
    return index === undefined ? undefined : { index, press: { ...noPress, confirm: true } };
  }

  /** Applies this frame's buttons, or a tap in their place, to the menu that is up. */
  private takePress(press: MenuPress) {
    const tapped = this.takeTap();
    const step = stepMenu(this.rows(), tapped?.index ?? this.index, tapped?.press ?? press);
    this.index = step.index;
    for (const event of step.events) {
      if (event.kind === "change") this.change(event.id, event.step);
      // Leaving a screen ends the frame: whatever else was pressed was meant for the screen just left.
      if (event.kind === "back" || event.kind === "choose") {
        if (event.kind === "back" || event.id === "back") this.goBack();
        else this.choose(event.id);
        return;
      }
    }
  }

  private choose(id: string) {
    // Phaser hands a scene its last data again when given none, so both say which flight is meant.
    if (id === "start") this.scene.start(sceneKeys.flight, { demo: false });
    if (id === "demo") this.scene.start(sceneKeys.flight, { demo: true });
    if (id === "options" || id === "controls" || id === "test" || id === "practice") this.open(id, 0);
    if (id === "fly") location.assign(practiceHref(this.practice));
    if (id === "tune") location.assign(tuneOpenUrl(location.href));
    if (isToolPage(id)) location.assign(toolPages[id]);
  }

  private goBack() {
    const left = this.screen;
    const parent = parents[left];
    if (!parent) return;
    this.open(parent, 0);
    this.index = this.rows().findIndex((row) => row.id === left);
  }

  private open(screen: ScreenId, index: number) {
    this.screen = screen;
    this.index = index;
    // The press that opened this screen chooses nothing in it.
    this.menuInput = newMenuInput();
    for (const part of this.fighter) part.setVisible(screen === "title");
  }

  private change(id: string, step: -1 | 1) {
    this.practice = stepPractice(this.practice, id, step);
    if (id === "sound") this.unsaved = !combatAudio.setSound(step > 0);
    if (!isOption(id)) return;
    const { options, saved } = changeOption(browserStorage(), this.options, id, step);
    this.options = options;
    this.unsaved = !saved;
    // No flight is running to take the new levels up.
    combatAudio.levels();
    if (id === "effects") combatAudio.cue("pickup");
  }

  private draw() {
    for (const layer of [this.ground, this.fire, this.flashes, this.words]) layer.clear();
    drawStrokes(this.ground, titleGround(this.seconds));
    const { strokes, texts } = this.picture();
    drawStrokes(this.words, strokes, texts);
    if (this.screen === "title") this.weapons.draw(this.fire, this.flashes, this.time.now);
  }

  private picture(): { strokes: ArtStroke[]; texts: ArtText[] } {
    const soundLocked = combatAudio.locked();
    const { index, options, unsaved } = this;
    if (this.screen === "options")
      return optionsPicture({ options, soundOn: combatAudio.soundOn(), index, unsaved, soundLocked });
    if (this.screen === "controls") {
      const kind = this.padId === undefined ? this.lastHand : "pad";
      return controlsPicture({ id: this.padId, kind, soundLocked });
    }
    if (this.screen === "test") return testPicture({ index, soundLocked });
    if (this.screen === "practice") return practicePicture({ practice: this.practice, index, soundLocked });
    const state = { high: this.high, index, soundLocked };
    return {
      strokes: [...titleCallouts(this.seconds), ...titleMenuStrokes(state)],
      texts: titleTexts(state, this.seconds),
    };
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
        this.lastHand = "keys";
      },
      { signal },
    );
    window.addEventListener("keyup", (event) => this.keys.up(event.code), { signal });
    window.addEventListener("blur", () => this.keys.clear(), { signal });
    const { canvas } = this.game;
    canvas.addEventListener(
      "pointerdown",
      ({ clientX, clientY, button, pointerType }) => {
        // A finger or the main mouse button.
        if (button !== 0) return;
        this.lastHand = pointerType === "mouse" ? "keys" : "touch";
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
function drawStrokes(graphics: Phaser.GameObjects.Graphics, strokes: readonly ArtStroke[], texts: ArtText[] = []) {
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
