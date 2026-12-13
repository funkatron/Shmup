// The route timeline page: the same table `npm run timeline` prints, using this device's saved tuning.
import { timelineCells, timelineHeader, timelineRows } from "./timeline";
import { defaultTuning, readTuning, tuningStorageKey } from "./tuning";

const strings = {
  saved: "Join passes from the tuning saved on this device.",
  defaults: "Default join passes. Tune them in the flight with ?tune.",
};

function savedText() {
  try {
    return localStorage.getItem(tuningStorageKey);
  } catch {
    // Storage is optional: private browsing and embedded views can refuse it.
    return null;
  }
}

const saved = savedText();
const tuning = saved === null ? defaultTuning : readTuning(saved);
const table = document.querySelector("table")!;
table.caption!.textContent = saved === null ? strings.defaults : strings.saved;
table.tHead!.rows[0].append(
  ...timelineHeader.map((label) => Object.assign(document.createElement("th"), { scope: "col", textContent: label })),
);
let district = "";
for (const row of timelineRows(tuning)) {
  const tr = table.tBodies[0].insertRow();
  if (row.district !== district) tr.className = "district-start";
  district = row.district;
  for (const text of timelineCells(row)) tr.insertCell().textContent = text;
}
