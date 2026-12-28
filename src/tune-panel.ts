// The ?tune panel, reached from the Tune button on any page: the fighter's loadout and an invulnerable switch, then sliders for enemy sizes,
// speeds and join passes, all saved on this device. Fighter changes apply at once; enemy values
// apply when the flight restarts, so a change never resizes an enemy mid-flight.
import type { EnemyKind, Joins } from "./encounters";
import { frameReadout, slowMomentLines, type FrameMeter, type SecondSample } from "./frame-meter";
import { passSeconds, valleyStart } from "./meridian";
import { browserStorage, readSaved, removeSaved, writeSaved } from "./save";
import {
  enemyKinds,
  joinKeys,
  joinLimits,
  loadoutKeys,
  loadoutLimits,
  readTuning,
  tuningLimits,
  tuningStorageKey,
  tuningSummary,
  valleyJoinKeys,
  fighterName,
  type Loadout,
  type Tuning,
  weaponNames,
} from "./tuning";
import { enemyBehaviorIds, enemyBehaviorNames, enemyBehaviorParams, type EnemyBehaviorId } from "./enemy-tuning";
import { fighterParams } from "./fighter-tuning";
import { soundGroup, soundParams } from "./sound-levels";
import { survivalGroup, survivalParams } from "./survival";
import { sliderValueText, type SliderParam, type SliderValues } from "./slider-param";
import { weaponIds, weaponParams, weaponValueText, type WeaponId, type WeaponValues } from "./weapon-tuning";

const strings = {
  open: "Tune",
  openRestarts: "Tune: restarts the flight in tune mode",
  title: "Tune the flight",
  intro:
    "Saved on this device. Your fighter changes at once; enemy changes apply when you restart the flight. Copy values also lists slow moments.",
  fighter: "Your fighter",
  fighterTrialNote: "Applied at once. Tap Select (−) or E to change gear.",
  survivalNote:
    "Safe time, shot speed and bomb damage apply at once. Continues apply at the next game over. Lives and bombs apply when you restart the flight. The Super Warden takes double the bomb damage. With Invulnerable on, hits cost nothing.",
  soundNote: "Applied from the next sound on. 100% is the game's own level.",
  weapons: "Weapons",
  weaponsNote: "The same sliders as the weapons tool. Changes apply at once.",
  invulnerable: "Invulnerable: hits flash and count, but cost nothing",
  hitAreas: "Show hit areas: outlines what can hit and be hit",
  enemyBehavior: "Enemy behavior",
  enemyBehaviorNote:
    "The same sliders as the enemy behavior tool. Changes apply when you restart. Distances are pixels on the 360 × 480 play area; heights count down from its top edge.",
  sizes: "Enemy size (pixels wide)",
  speeds: "Enemy speed (× designed speed)",
  opening: "Opening: pass each type joins",
  openingNote: "Passes are 10 seconds long and count from 0.",
  valley: "Lower Valley: passes after the descent begins",
  restart: "Restart with these values",
  copy: "Copy values",
  reset: "Reset to defaults",
  close: "Close",
  timeline: "Read the route timeline",
  copied: "Copied. Paste it in chat.",
  copyBlocked: "Copying was blocked. Select the text below and copy it.",
  resetDone: "Defaults restored. Restart to fly them.",
  storageBlocked: "This browser would not save the values. They last until you leave the page.",
  loadout: {
    cannon: "Cannon level",
    missiles: "Missile level",
    drones: "Drones",
  } satisfies Record<keyof Loadout, string>,
  kinds: {
    scout: "Scout",
    raider: "Raider",
    striker: "Striker",
    stalker: "Stalker",
    carrier: "Carrier",
    frigate: "Frigate",
  } satisfies Record<EnemyKind, string>,
  joins: {
    raider: "Raider",
    carrier: "Carrier",
    frigate: "Frigate",
    strikers: "Strikers",
    fullScouts: "Full scout flights",
    valleyReaper: "Reaper",
    valleyStalkers: "Stalkers and roof guns",
    valleyFull: "Full script",
  } satisfies Record<keyof Joins, string>,
};

const passTime = new Intl.NumberFormat("en", { minimumIntegerDigits: 2 });
const speedFormat = new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// Valley passes count from the descent, but the label shows route time so it matches the timeline.
const passLabel = (pass: number, valley: boolean) => {
  const seconds = (valley ? valleyStart : 0) + pass * passSeconds;
  return `pass ${pass} (${Math.floor(seconds / 60)}:${passTime.format(seconds % 60)})`;
};

const tuneParam = "tune";
// `?tune=open` is tune mode that opens the panel as the page loads.
const openOnLoad = "open";

/** This page's address in tune mode with the panel opening on load, keeping its other parameters. */
export function tuneOpenUrl(href: string) {
  const url = new URL(href);
  url.searchParams.set(tuneParam, openOnLoad);
  return url.href;
}

/** Whether this address asks for the panel to open on load. */
export function opensOnLoad(href: string) {
  return new URL(href).searchParams.get(tuneParam) === openOnLoad;
}

/** The same address in tune mode without opening the panel, so a reload does not reopen it. */
export function settledTuneUrl(href: string) {
  const url = new URL(href);
  url.searchParams.set(tuneParam, "");
  return url.href;
}

function placeOpenButton(open: HTMLButtonElement) {
  open.id = "tune-open";
  // After the existing buttons, so they keep their places.
  document.querySelector("#controls-toggle")?.after(open);
}

/** Without ?tune: a Tune button that reloads the page in tune mode with the panel open. */
export function mountTuneLink() {
  const open = Object.assign(document.createElement("button"), { type: "button", textContent: strings.open });
  open.setAttribute("aria-label", strings.openRestarts);
  open.addEventListener("click", () => location.assign(tuneOpenUrl(location.href)));
  placeOpenButton(open);
}

/** The saved tuning text, or null where there is none or storage is refused. */
export const savedTuning = () => readSaved(browserStorage(), tuningStorageKey);
const clearTuning = () => removeSaved(browserStorage(), tuningStorageKey);
const saveTuning = (tuning: Tuning) => writeSaved(browserStorage(), tuningStorageKey, JSON.stringify(tuning));

type SliderGroup = "widths" | "speeds" | "joins" | "loadout";
type Slider = {
  input: HTMLInputElement;
  value: HTMLSpanElement;
  /** The slider's value in the current tuning. */
  read: () => number;
  describe: (value: number) => string;
};

/** What the panel reports at once, so each fighter control changes only its own setting. */
export type FighterChanges = {
  loadout: (loadout: Loadout) => void;
  invulnerable: (on: boolean) => void;
  hitAreas: (on: boolean) => void;
  fighter: (values: SliderValues) => void;
  survival: (values: SliderValues) => void;
  sound: (values: SliderValues) => void;
  weapons: (weapons: Record<WeaponId, WeaponValues>) => void;
};

/** Adds the Tune button and its dialog, opening it at once for `?tune=open`. Call only in tune mode. */
export function mountTunePanel(commit: string, frameMeter: FrameMeter, fighterChanged: FighterChanges) {
  let tuning = readTuning(savedTuning());
  const sliders: Slider[] = [];
  const dialog = document.createElement("dialog");
  dialog.id = "tune";
  dialog.setAttribute("aria-labelledby", "tune-title");
  const heading = Object.assign(document.createElement("h2"), { id: "tune-title", textContent: strings.title });
  const intro = Object.assign(document.createElement("p"), { textContent: strings.intro });
  const status = Object.assign(document.createElement("p"), { className: "tune-status" });
  status.setAttribute("role", "status");
  const fallback = Object.assign(document.createElement("textarea"), { readOnly: true, rows: 6, hidden: true });
  fallback.setAttribute("aria-label", strings.copy);

  const describe = (group: SliderGroup, key: string, value: number) => {
    if (group === "widths") return String(value);
    if (group === "speeds") return `×${speedFormat.format(value)}`;
    if (group === "loadout") return String(value);
    return passLabel(value, valleyJoinKeys.includes(key as keyof Joins));
  };
  const show = (slider: Slider) => {
    const value = slider.read();
    slider.input.value = String(value);
    // The slider announces its value text; the visible copy stays out of the accessibility tree
    // so each value does not become a live region.
    slider.value.textContent = slider.describe(value);
    slider.input.setAttribute("aria-valuetext", slider.value.textContent);
  };
  const fieldset = (legend: string, note?: string) => {
    const set = document.createElement("fieldset");
    set.append(Object.assign(document.createElement("legend"), { textContent: legend }));
    if (note) set.append(Object.assign(document.createElement("p"), { textContent: note }));
    return set;
  };
  /** One labelled slider. `write` stores the new value in `tuning`; `changed` then reports it. */
  const addRow = (
    parent: HTMLElement,
    id: string,
    label: string,
    limits: { min: number; max: number; step: number },
    access: Pick<Slider, "read" | "describe"> & { write: (value: number) => void; changed?: () => void },
    rowClass = "tune-row",
  ) => {
    const row = Object.assign(document.createElement("div"), { className: rowClass });
    const name = Object.assign(document.createElement("label"), { htmlFor: id, textContent: label });
    const input = Object.assign(document.createElement("input"), {
      id,
      type: "range",
      min: String(limits.min),
      max: String(limits.max),
      step: String(limits.step),
    });
    const value = Object.assign(document.createElement("span"), { className: "tune-value" });
    value.setAttribute("aria-hidden", "true");
    const slider = { input, value, read: access.read, describe: access.describe };
    input.addEventListener("input", () => {
      access.write(Number(input.value));
      show(slider);
      fallback.hidden = true;
      status.textContent = saveTuning(tuning) ? "" : strings.storageBlocked;
      access.changed?.();
    });
    row.append(name, input, value);
    parent.append(row);
    sliders.push(slider);
    show(slider);
  };
  const addSlider = (
    set: HTMLFieldSetElement,
    group: SliderGroup,
    key: string,
    label: string,
    limits: { min: number; max: number; step: number },
  ) =>
    addRow(set, `tune-${group}-${key}`, label, limits, {
      read: () => tuning[group][key as never] as number,
      describe: (value) => describe(group, key, value),
      write: (value) => {
        tuning = readTuning(JSON.stringify({ ...tuning, [group]: { ...tuning[group], [key]: value } }));
      },
      changed: group === "loadout" ? () => fighterChanged.loadout(tuning.loadout) : undefined,
    });
  /** A folded group of sliders saved together under `group`: a heading, a note, and its fieldsets. */
  const sliderSection = (
    group: "fighter" | "survival" | "sound",
    title: string,
    note: string,
    params: SliderParam[],
  ) => {
    const section = document.createElement("details");
    section.append(
      Object.assign(document.createElement("summary"), { textContent: title }),
      Object.assign(document.createElement("p"), { textContent: note }),
    );
    const groups = new Map<string, HTMLFieldSetElement>();
    for (const q of params) {
      const set = groups.get(q.group) ?? fieldset(q.group);
      groups.set(q.group, set);
      addRow(
        set,
        `tune-${group}-${q.key}`,
        q.label,
        q,
        {
          read: () => tuning[group][q.key],
          describe: (value) => sliderValueText(q, value),
          write: (value) => {
            tuning = readTuning(JSON.stringify({ ...tuning, [group]: { ...tuning[group], [q.key]: value } }));
          },
          changed: () => fighterChanged[group](tuning[group]),
        },
        "tune-row tune-wide",
      );
    }
    section.append(...groups.values());
    return section;
  };

  /** A weapon's sliders, folded away until asked for and grouped as in the weapons tool. */
  const weaponSection = (weapon: WeaponId) => {
    const section = document.createElement("details");
    section.append(Object.assign(document.createElement("summary"), { textContent: weaponNames[weapon] }));
    const groups = new Map<string, HTMLFieldSetElement>();
    for (const q of weaponParams[weapon]) {
      const set = groups.get(q.group) ?? fieldset(q.group);
      groups.set(q.group, set);
      addRow(
        set,
        `tune-${weapon}-${q.key}`,
        q.label,
        q,
        {
          read: () => tuning.weapons[weapon][q.key],
          describe: (value) => weaponValueText(q, value),
          write: (value) => {
            const weapons = { ...tuning.weapons, [weapon]: { ...tuning.weapons[weapon], [q.key]: value } };
            tuning = readTuning(JSON.stringify({ ...tuning, weapons }));
          },
          changed: () => fighterChanged.weapons(tuning.weapons),
        },
        "tune-row tune-wide",
      );
    }
    section.append(...groups.values());
    return section;
  };

  /** An enemy's behavior sliders, folded away and grouped as in the enemy behavior tool. */
  const enemySection = (enemy: EnemyBehaviorId) => {
    const section = document.createElement("details");
    section.append(Object.assign(document.createElement("summary"), { textContent: enemyBehaviorNames[enemy] }));
    const groups = new Map<string, HTMLFieldSetElement>();
    for (const q of enemyBehaviorParams[enemy]) {
      const set = groups.get(q.group) ?? fieldset(q.group);
      groups.set(q.group, set);
      addRow(
        set,
        `tune-${enemy}-${q.key}`,
        q.label,
        q,
        {
          read: () => tuning.enemies[enemy][q.key],
          describe: (value) => sliderValueText(q, value),
          write: (value) => {
            const enemies = { ...tuning.enemies, [enemy]: { ...tuning.enemies[enemy], [q.key]: value } };
            tuning = readTuning(JSON.stringify({ ...tuning, enemies }));
          },
        },
        "tune-row tune-wide",
      );
    }
    section.append(...groups.values());
    return section;
  };

  const fighter = fieldset(strings.fighter);
  for (const key of loadoutKeys) addSlider(fighter, "loadout", key, strings.loadout[key], loadoutLimits(key));
  const switches = (["invulnerable", "hitAreas"] as const).map((key) => {
    const row = Object.assign(document.createElement("div"), { className: "tune-row tune-check" });
    const box = Object.assign(document.createElement("input"), { id: `tune-${key}`, type: "checkbox" });
    const show = () => (box.checked = tuning[key]);
    box.addEventListener("change", () => {
      tuning = { ...tuning, [key]: box.checked };
      fallback.hidden = true;
      status.textContent = saveTuning(tuning) ? "" : strings.storageBlocked;
      fighterChanged[key](tuning[key]);
    });
    row.append(box, Object.assign(document.createElement("label"), { htmlFor: box.id, textContent: strings[key] }));
    fighter.append(row);
    show();
    return { key, show };
  });
  fighter.append(
    sliderSection("fighter", fighterName, strings.fighterTrialNote, fighterParams),
    sliderSection("survival", survivalGroup, strings.survivalNote, survivalParams),
    sliderSection("sound", soundGroup, strings.soundNote, soundParams),
  );

  const weapons = fieldset(strings.weapons, strings.weaponsNote);
  weapons.append(...weaponIds.map(weaponSection));

  const enemies = fieldset(strings.enemyBehavior, strings.enemyBehaviorNote);
  enemies.append(...enemyBehaviorIds.map(enemySection));

  const sizes = fieldset(strings.sizes);
  const speeds = fieldset(strings.speeds);
  for (const kind of enemyKinds) {
    addSlider(sizes, "widths", kind, strings.kinds[kind], tuningLimits.width);
    addSlider(speeds, "speeds", kind, strings.kinds[kind], tuningLimits.speed);
  }
  const opening = fieldset(strings.opening, strings.openingNote);
  const valley = fieldset(strings.valley);
  for (const key of joinKeys) {
    addSlider(valleyJoinKeys.includes(key) ? valley : opening, "joins", key, strings.joins[key], joinLimits(key));
  }

  const button = (text: string, onClick: () => void) => {
    const element = Object.assign(document.createElement("button"), { type: "button", textContent: text });
    element.addEventListener("click", onClick);
    return element;
  };
  const actions = Object.assign(document.createElement("div"), { className: "tune-actions" });
  actions.append(
    button(strings.restart, () => location.reload()),
    button(strings.copy, async () => {
      const text = [tuningSummary(tuning, commit), ...slowMomentLines(frameMeter.slowMoments())].join("\n");
      try {
        await navigator.clipboard.writeText(text);
        fallback.hidden = true;
        status.textContent = strings.copied;
      } catch {
        fallback.value = text;
        fallback.hidden = false;
        fallback.select();
        status.textContent = strings.copyBlocked;
      }
    }),
    button(strings.reset, () => {
      tuning = readTuning(null);
      sliders.forEach(show);
      fighterChanged.loadout(tuning.loadout);
      fighterChanged.fighter(tuning.fighter);
      fighterChanged.survival(tuning.survival);
      fighterChanged.sound(tuning.sound);
      fighterChanged.weapons(tuning.weapons);
      for (const { key, show } of switches) {
        show();
        fighterChanged[key](tuning[key]);
      }
      fallback.hidden = true;
      status.textContent = clearTuning() ? strings.resetDone : strings.storageBlocked;
    }),
    button(strings.close, () => dialog.close()),
  );
  const timeline = Object.assign(document.createElement("a"), {
    href: "./timeline.html",
    textContent: strings.timeline,
  });
  intro.append(" ", timeline);
  dialog.append(heading, intro, fighter, weapons, enemies, sizes, speeds, opening, valley, actions, status, fallback);
  document.body.append(dialog);

  placeOpenButton(button(strings.open, () => dialog.showModal()));
  if (opensOnLoad(location.href)) {
    history.replaceState(history.state, "", settledTuneUrl(location.href));
    dialog.showModal();
  }

  // In the score row, which has room to spare, so the header keeps its height.
  const frames = Object.assign(document.createElement("span"), { id: "frames" });
  document.querySelector("#build")?.after(frames);
  return {
    showFrames(sample: SecondSample) {
      frames.textContent = frameReadout(sample);
    },
  };
}
