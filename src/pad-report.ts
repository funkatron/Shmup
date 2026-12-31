// What a controller reports, for the controller test page (src/controller-page.ts): which button
// numbers are down, the stick values, the guided pass that asks for one named button at a time, and
// the text pasted back into chat. No DOM here, so all of it is tested without a browser.
import { actions, padButtons, type Action, type PadInput } from "./actions";

export type PadReport = { id: string; mapping: string; pressed: number[]; axes: number[] };

const axisDecimals = 2;

/** What a connected controller reports right now. Axes are rounded to two places. */
export function padReport(pad: PadInput & { id: string; mapping: string }): PadReport {
  const pressed = pad.buttons.flatMap((button, index) => (button.pressed ? [index] : []));
  // Adding zero turns a rounded -0 into 0, so a centred stick never reads as "-0".
  const axes = pad.axes.map((value) => Number(value.toFixed(axisDecimals)) + 0);
  return { id: pad.id, mapping: pad.mapping, pressed, axes };
}

const actionNames: Readonly<Record<Action, string>> = {
  up: "Up",
  down: "Down",
  left: "Left",
  right: "Right",
  cannon: "Cannon",
  missiles: "Missiles",
  formation: "Formation",
  gear: "Change speed",
  bomb: "Super bomb",
  pause: "Pause",
  controls: "Show or hide the touch deck",
  flyAgain: "Fly again",
  menuConfirm: "Choose in a menu",
  menuBack: "Back in a menu",
};

/** What the game uses button number `button` for on the controller called `id`; empty when it uses it for nothing. */
export const gameActionNames = (id: string, button: number): string[] =>
  actions.filter((action) => padButtons(id, action).includes(button)).map((action) => actionNames[action]);

/** The buttons the guided pass asks for, in order, named by where they sit on the controller. */
export const passButtons = ["bottom", "right", "left", "top", "L", "R", "Start", "Select"] as const;
export type PassButton = (typeof passButtons)[number];

/** The number each asked-for button arrived as; `null` for one that was skipped. */
export type NamedButtons = Partial<Record<PassButton, number | null>>;

/**
 * Where the guided pass has got to. `armed` is false until every button is up, so a button still
 * held from the step before is not taken as the answer to the next one.
 */
export type PassState = { step: number; armed: boolean; named: NamedButtons };

export const passStart: PassState = { step: 0, armed: false, named: {} };

export const passFinished = (state: PassState) => state.step >= passButtons.length;

/** The pass after one reading of the controller: the first button to go down answers the step. */
export function advancePass(state: PassState, pressed: readonly number[]): PassState {
  if (passFinished(state)) return state;
  if (!state.armed) return pressed.length === 0 ? { ...state, armed: true } : state;
  if (pressed.length === 0) return state;
  return answerStep(state, pressed[0]);
}

/**
 * The pass when no controller can be read: it must see every button up again before taking an
 * answer, so the press that wakes a sleeping controller is not recorded as the button asked for.
 */
export function disarmPass(state: PassState): PassState {
  return state.armed ? { ...state, armed: false } : state;
}

/** The pass with the current step left unanswered, for a button the controller does not have. */
export function skipStep(state: PassState): PassState {
  return passFinished(state) ? state : answerStep(state, null);
}

function answerStep(state: PassState, answer: number | null): PassState {
  return { step: state.step + 1, armed: false, named: { ...state.named, [passButtons[state.step]]: answer } };
}

const reportStrings = {
  title: "Surrender controller report",
  id: (id: string) => `id: ${id}`,
  mapping: (mapping: string) => `mapping: ${mapping}`,
  noMapping: "(empty)",
  counts: (buttons: number, axes: number) => `buttons: ${buttons}, axes: ${axes}`,
  named: (name: string, number: number) => `${name}: ${number}`,
  skipped: (name: string) => `${name}: skipped`,
  notAsked: (name: string) => `${name}: not asked yet`,
};

/**
 * The text Edward pastes in chat: the id, the mapping, how many buttons and axes the controller
 * has, and each button he named with its number.
 */
export function padReportText(
  pad: { id: string; mapping: string; buttons: number; axes: number },
  named: NamedButtons,
): string {
  const lines = passButtons.map((name) => {
    const number = named[name];
    if (number === undefined) return reportStrings.notAsked(name);
    return number === null ? reportStrings.skipped(name) : reportStrings.named(name, number);
  });
  return [
    reportStrings.title,
    reportStrings.id(pad.id),
    reportStrings.mapping(pad.mapping || reportStrings.noMapping),
    reportStrings.counts(pad.buttons, pad.axes),
    ...lines,
  ].join("\n");
}
