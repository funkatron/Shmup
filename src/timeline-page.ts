// The route timeline page: the same table `npm run timeline` prints.
import { timelineCells, timelineHeader, timelineRows } from "./timeline";

const strings = {
  caption: "What each 10-second pass of the route sends.",
};

const table = document.querySelector("table")!;
table.caption!.textContent = strings.caption;
table.tHead!.rows[0].append(
  ...timelineHeader.map((label) => Object.assign(document.createElement("th"), { scope: "col", textContent: label })),
);
let district = "";
for (const row of timelineRows()) {
  const tr = table.tBodies[0].insertRow();
  if (row.district !== district) tr.className = "district-start";
  district = row.district;
  for (const text of timelineCells(row)) tr.insertCell().textContent = text;
}
