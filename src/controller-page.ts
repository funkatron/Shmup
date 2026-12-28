// The controller test page: what this device's browser reports for the connected controller, and a
// guided pass that asks for one button at a time and records the number it arrives as. Browsers do
// not agree on the numbers (iPad Safari numbers an 8BitDo Lite 2 by its printed letters, not by
// position), so the report copied from here is what the game's button map is checked against.
import {
  advancePass,
  disarmPass,
  gameActionNames,
  padReport,
  padReportText,
  passButtons,
  passFinished,
  passStart,
  skipStep,
  type PassButton,
  type PassState,
} from "./pad-report";

const strings = {
  noController: "No controller found. Press any button on the controller to wake it.",
  controller: (id: string, mapping: string) => `Controller: ${id}. Mapping: ${mapping}.`,
  noMapping: "none given",
  passHeading: "Guided pass",
  passIntro: "Press each button as it is asked for. The page records the number the button arrives as.",
  prompts: {
    bottom: "Press the BOTTOM face button.",
    right: "Press the RIGHT face button.",
    left: "Press the LEFT face button.",
    top: "Press the TOP face button.",
    L: "Press the L shoulder button.",
    R: "Press the R shoulder button.",
    Start: "Press Start (+).",
    Select: "Press Select (−).",
  } satisfies Record<PassButton, string>,
  release: "Let go of every button.",
  stillDown: (numbers: string) => `Let go of every button. Still down: ${numbers}.`,
  passDone: "Done. Press Copy report and paste it in chat.",
  passWaiting: "Waiting for a controller.",
  skip: "Skip this button",
  restart: "Start again",
  namedCaption: "The buttons asked for and the numbers they arrived as.",
  namedHeader: ["Button asked for", "Number"],
  buttonNames: {
    bottom: "Bottom face button",
    right: "Right face button",
    left: "Left face button",
    top: "Top face button",
    L: "L shoulder",
    R: "R shoulder",
    Start: "Start (+)",
    Select: "Select (−)",
  } satisfies Record<PassButton, string>,
  notAsked: "–",
  skipped: "skipped",
  copy: "Copy report",
  copied: "Copied. Paste it in chat.",
  copyBlocked: "Copying is blocked here. The report is selected below: copy it by hand.",
  copyNothing: "No controller has been seen yet, so there is nothing to report.",
  reportLabel: "Report",
  liveHeading: "Live readings",
  buttonsCaption: "Every button number the controller has, and what the game uses that number for today.",
  buttonsHeader: ["Number", "State", "The game uses it for"],
  down: "DOWN",
  up: "up",
  noAction: "–",
  axesCaption: "Stick and axis values, from -1 to 1.",
  axesHeader: ["Axis", "Value"],
};

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const status = element("status");
const prompt = element("prompt");
const copyStatus = element("copy-status");
const report = element<HTMLTextAreaElement>("report");
const namedTable = element<HTMLTableElement>("named");
const buttonsTable = element<HTMLTableElement>("buttons");
const axesTable = element<HTMLTableElement>("axes");

/** What the last controller seen had, kept so the report can still be copied after it sleeps. */
type SeenPad = { id: string; mapping: string; buttons: number; axes: number };
let seen: SeenPad | undefined;
let pass: PassState = passStart;

function fillTable(table: HTMLTableElement, caption: string, header: string[]) {
  table.caption!.textContent = caption;
  table.tHead!.rows[0].append(
    ...header.map((label) => Object.assign(document.createElement("th"), { scope: "col", textContent: label })),
  );
}

/** Sets text only when it differs, so a live region is announced once and not on every frame. */
function setText(target: HTMLElement, text: string) {
  if (target.textContent !== text) target.textContent = text;
}

/** Makes `body` hold `count` rows of `cells` cells each, keeping the rows it already has. */
function sizeRows(body: HTMLTableSectionElement, count: number, cells: number) {
  while (body.rows.length > count) body.deleteRow(-1);
  while (body.rows.length < count) {
    const row = body.insertRow();
    for (let cell = 0; cell < cells; cell++) row.insertCell();
  }
}

function showPass(connected: boolean, pressed: readonly number[]) {
  const asked = passButtons[pass.step];
  if (passFinished(pass)) setText(prompt, strings.passDone);
  else if (!connected) setText(prompt, strings.passWaiting);
  else if (pass.armed) setText(prompt, strings.prompts[asked]);
  // Naming the numbers shows a button that reads as held all the time, which Skip cannot get past.
  else setText(prompt, pressed.length ? strings.stillDown(pressed.join(", ")) : strings.release);

  const body = namedTable.tBodies[0];
  sizeRows(body, passButtons.length, strings.namedHeader.length);
  passButtons.forEach((name, index) => {
    const number = pass.named[name];
    const answer = number === undefined ? strings.notAsked : number === null ? strings.skipped : String(number);
    setText(body.rows[index].cells[0], strings.buttonNames[name]);
    setText(body.rows[index].cells[1], answer);
  });
  // Written only when it changes, so a selection made to copy the report by hand is not thrown away.
  const text = seen ? padReportText(seen, pass.named) : "";
  if (report.value !== text) report.value = text;
}

function showReadings(id: string, pressed: readonly number[], buttonCount: number, axes: readonly number[]) {
  const buttons = buttonsTable.tBodies[0];
  sizeRows(buttons, buttonCount, strings.buttonsHeader.length);
  for (let index = 0; index < buttonCount; index++) {
    const row = buttons.rows[index];
    const down = pressed.includes(index);
    row.classList.toggle("down", down);
    setText(row.cells[0], String(index));
    setText(row.cells[1], down ? strings.down : strings.up);
    setText(row.cells[2], gameActionNames(id, index).join(", ") || strings.noAction);
  }
  const axisRows = axesTable.tBodies[0];
  sizeRows(axisRows, axes.length, strings.axesHeader.length);
  axes.forEach((value, index) => {
    setText(axisRows.rows[index].cells[0], String(index));
    setText(axisRows.rows[index].cells[1], value.toFixed(2));
  });
}

function readController() {
  // The same choice the game makes (src/main.ts): the first controller that is connected.
  const pads = navigator.getGamepads?.() ?? [];
  const pad = Array.from(pads).find((controller) => controller?.connected);
  if (pad) {
    const reading = padReport(pad);
    seen = { id: reading.id, mapping: reading.mapping, buttons: pad.buttons.length, axes: pad.axes.length };
    pass = advancePass(pass, reading.pressed);
    setText(status, strings.controller(reading.id, reading.mapping || strings.noMapping));
    showReadings(reading.id, reading.pressed, pad.buttons.length, reading.axes);
  } else {
    pass = disarmPass(pass);
    setText(status, strings.noController);
    showReadings("", [], 0, []);
  }
  showPass(Boolean(pad), pad ? padReport(pad).pressed : []);
  requestAnimationFrame(readController);
}

async function copyReport() {
  if (!seen) {
    copyStatus.textContent = strings.copyNothing;
    return;
  }
  const text = padReportText(seen, pass.named);
  try {
    await navigator.clipboard.writeText(text);
    copyStatus.textContent = strings.copied;
  } catch {
    // The clipboard can be refused (an insecure page, or a denied permission): leave the text selected.
    report.focus();
    report.select();
    copyStatus.textContent = strings.copyBlocked;
  }
}

element("pass-heading").textContent = strings.passHeading;
element("pass-intro").textContent = strings.passIntro;
element("live-heading").textContent = strings.liveHeading;
element("report-label").textContent = strings.reportLabel;
fillTable(namedTable, strings.namedCaption, strings.namedHeader);
fillTable(buttonsTable, strings.buttonsCaption, strings.buttonsHeader);
fillTable(axesTable, strings.axesCaption, strings.axesHeader);

const skip = element<HTMLButtonElement>("skip");
skip.textContent = strings.skip;
skip.addEventListener("click", () => (pass = skipStep(pass)));
const restart = element<HTMLButtonElement>("restart");
restart.textContent = strings.restart;
restart.addEventListener("click", () => {
  pass = passStart;
  copyStatus.textContent = "";
});
const copy = element<HTMLButtonElement>("copy");
copy.textContent = strings.copy;
copy.addEventListener("click", () => void copyReport());

readController();
