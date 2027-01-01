// The title: what the game's bare address opens. It draws the picture and menu of src/title-art.ts and the
// weapons of src/title-weapons.ts, moves through the menu by controller, keys or taps, and starts the flight.
// The Options, Controls, Test and Practice screens open over it, with the fighter put away and the ground still
// moving.
import Phaser from "phaser";
import { beam, prepareTraces } from "./beam";
import { controlsLayout, controlsPicture, controlsRows } from "./controls-art";
import { combatAudio } from "./game-audio";
import { readHighScore } from "./high-score";
import { noPress, stepMenu, type MenuPress, type MenuRow } from "./menu";
import { MenuReader, type Tap } from "./menu-reader";
import { drawStrokes } from "./line-art";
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
  private reader = new MenuReader();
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
  /** The controller's name while one is connected. */
  private padId?: string;

  constructor() {
    super(sceneKeys.title);
  }

  /** `high` comes back with the player from a flight, where the high score may not have been saved. */
  init(data: { high?: number }) {
    this.high = Math.max(readHighScore(browserStorage()), data.high ?? 0);
  }

  create() {
    // The canvas is a whole multiple of the playfield; zoom so title coordinates stay 360 × 480.
    this.cameras.main.setZoom(this.scale.width / playfieldWidth).centerOn(playfieldWidth / 2, playfieldHeight / 2);
    this.reader.open();
    this.seconds = 0;
    this.remainderMs = 0;
    this.screen = "title";
    this.index = 0;
    this.unsaved = false;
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
    // What the flight left playing fades out.
    combatAudio.music("silent");
    this.padId = pad?.id;
    this.takePress(this.reader.read(pad, delta / 1000));
    this.draw();
  }

  private rows(): readonly MenuRow[] {
    if (this.screen === "options") return optionsRows(this.options, combatAudio.soundOn());
    if (this.screen === "practice") return practiceRows(this.practice);
    return { title: titleMenuRows, controls: controlsRows, test: testRows }[this.screen];
  }

  /** The row a tap landed on, and the press it stands for. */
  private tapped(tap: Tap): { index: number; press: MenuPress } | undefined {
    if (this.screen !== "title") return menuTap(this.rows(), layouts[this.screen], tap);
    const index = titleRowAt(tap.x, tap.y);
    return index === undefined ? undefined : { index, press: { ...noPress, confirm: true } };
  }

  /** Applies this frame's buttons, or a tap in their place, to the menu that is up. */
  private takePress({ press, tap }: { press: MenuPress; tap?: Tap }) {
    const tapped = tap && this.tapped(tap);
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
    this.reader.open();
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
      const kind = this.padId === undefined ? this.reader.lastHand : "pad";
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
    this.reader.listen(this.game.canvas, listeners.signal);
    deck().classList.add(deckClasses.onTitle);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      listeners.abort();
      detachAudio();
      deck().classList.remove(deckClasses.onTitle);
    });
  }
}

const deck = () => document.getElementById("deck")!;
