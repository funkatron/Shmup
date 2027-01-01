// The Test menu: every way to try one part of the game, in one place on the title (Edward, 2026-12-31: "All in one
// Test menu on the title"). Practice, Tune and the two tool pages open by address, exactly as their links do.
import { districtStarts } from "./meridian";
import type { MenuRow } from "./menu";
import { menuPicture, screenRows, type ScreenPicture } from "./menu-screen";

const strings = {
  test: "TEST",
  practice: "PRACTICE",
  demo: "WATCH DEMO",
  controller: "CONTROLLER TEST",
  tune: "TUNE",
  timeline: "ROUTE TIMELINE",
  back: "BACK",
  district: "DISTRICT",
  superWarden: "SUPER WARDEN",
  weapons: "WEAPONS",
  startingWeapons: "START",
  fullWeapons: "FULL",
  fly: "FLY",
  leaveDemo: "THE BOMB BUTTON ENDS THE DEMO",
};

type TestRowId = "practice" | "demo" | "controller" | "tune" | "timeline" | "back";
const action = <Id extends keyof typeof strings>(id: Id) => ({ id, label: strings[id], kind: "action" }) as const;
export const testRows: readonly (MenuRow & { id: TestRowId })[] = [
  action("practice"),
  action("demo"),
  action("controller"),
  action("tune"),
  action("timeline"),
  action("back"),
];
export const testLayout = screenRows(testRows.length);

/** The tool pages, beside the game's own (vite.config.ts builds all three). */
export const toolPages = { controller: "./controller.html", timeline: "./timeline.html" } as const;
export const isToolPage = (id: string): id is keyof typeof toolPages => Object.hasOwn(toolPages, id);

/** Where a practice can start: what the player reads, and the address's name for it. */
const places = [
  ...districtStarts.map(({ id, name }) => ({ encounter: id as string, name: name.toUpperCase() })),
  { encounter: "boss", name: strings.superWarden },
];

/** What is set on the Practice screen: a place on the list above, and every weapon at its top level or not. */
export type Practice = { district: number; full: boolean };
export const practiceStart: Practice = { district: 0, full: false };

type PracticeRowId = "district" | "weapons" | "fly" | "back";
export function practiceRows({ district, full }: Practice): readonly (MenuRow & { id: PracticeRowId })[] {
  return [
    {
      id: "district",
      label: strings.district,
      kind: "value",
      value: places[district].name,
      atMin: district === 0,
      atMax: district === places.length - 1,
    },
    {
      id: "weapons",
      label: strings.weapons,
      kind: "value",
      value: full ? strings.fullWeapons : strings.startingWeapons,
      atMin: !full,
      atMax: full,
    },
    action("fly"),
    action("back"),
  ];
}
export const practiceLayout = screenRows(practiceRows(practiceStart).length);

/** The practice with one of its two values moved a step, stopping at the ends. */
export function stepPractice(practice: Practice, id: string, step: -1 | 1): Practice {
  if (id === "weapons") return { ...practice, full: step > 0 };
  if (id !== "district") return practice;
  return { ...practice, district: Math.max(0, Math.min(places.length - 1, practice.district + step)) };
}

/** The playtest link for a practice. */
export function practiceHref({ district, full }: Practice) {
  const params = new URLSearchParams({ encounter: places[district].encounter });
  if (full) params.set("loadout", "max");
  return `?${params}`;
}

export const testPicture = ({ index, soundLocked }: { index: number; soundLocked: boolean }): ScreenPicture =>
  menuPicture({
    heading: strings.test,
    rows: testRows,
    layout: testLayout,
    index,
    // A controller hides the touch deck, and with it the demo's own way out.
    note: testRows[index].id === "demo" ? strings.leaveDemo : undefined,
    soundLocked,
  });

export const practicePicture = (state: { practice: Practice; index: number; soundLocked: boolean }): ScreenPicture =>
  menuPicture({
    heading: strings.practice,
    rows: practiceRows(state.practice),
    layout: practiceLayout,
    index: state.index,
    soundLocked: state.soundLocked,
  });
