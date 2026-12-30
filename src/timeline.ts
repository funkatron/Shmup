// A readable timeline of the route: who flies in each 10-second pass. The ?tune page and
// `npm run timeline` both print it from the same encounter table the game plays.
import { passRoster, raiderPairStart, reaperTime, scoutFlights, twinReaperLead, type ScoutSet } from "./encounters";
import { groundEntries } from "./ground-script";
import { passSeconds, route, routeCurtains, routeSeconds, valleyStart } from "./meridian";
import { obstacleExitY, obstacleY, valleyObstacles } from "./valley";

const strings = {
  scouts: (set: string, count: number) => `${count} scouts (${set})`,
  raiders: "raider pair",
  raider: "raider",
  carrier: "carrier",
  frigate: "frigate",
  patrol: "Warden patrol",
  strikers: "striker squadron",
  stalkers: "stalkers",
  roofGuns: (towers: number) => `roof guns (${towers} ${towers === 1 ? "tower" : "towers"})`,
  curtain: (shape: string) => `missile curtain (${shape})`,
  ground: (kinds: string[]) => `ground: ${kinds.join(", ")}`,
  descent: "descent, no new enemies",
  reaper: "Reaper arrives",
  twinReapers: "two Reapers arrive",
  none: "none",
  header: ["Pass", "Time", "District", "Enemies", "Notes"],
};

export type TimelineRow = { pass: number; start: number; district: string; enemies: string[]; notes: string[] };

const scoutCount = (set: ScoutSet) => scoutFlights[set].reduce((sum, flight) => sum + flight.count, 0);
const valleyPass = valleyStart / passSeconds;

/** Who flies in each pass of the route. */
export function timelineRows(): TimelineRow[] {
  const reaper = reaperTime();
  const twins = routeSeconds - twinReaperLead;
  return route.map((section, pass) => {
    const start = pass * passSeconds;
    const roster = passRoster(pass);
    const enemies: string[] = [];
    const notes: string[] = [];
    if (roster.scouts !== "none") enemies.push(strings.scouts(roster.scouts, scoutCount(roster.scouts)));
    if (roster.raider) enemies.push(start >= raiderPairStart ? strings.raiders : strings.raider);
    if (roster.carrier) enemies.push(strings.carrier);
    if (section.patrol) enemies.push(strings.patrol);
    if (roster.frigate) enemies.push(strings.frigate);
    if (roster.strikers) enemies.push(strings.strikers);
    if (roster.stalkers && pass >= valleyPass) enemies.push(strings.stalkers);
    // Roof guns mount on side towers while they are on screen, like the scene's updateBastions.
    const towers = valleyObstacles.filter(
      (obstacle) =>
        obstacle.kind === "tower" &&
        obstacle.x !== 180 &&
        obstacle.entry < start + passSeconds &&
        obstacleY(obstacle, start) < obstacleExitY,
    ).length;
    if (roster.bastions && towers > 0) enemies.push(strings.roofGuns(towers));
    const ground = groundEntries.filter(({ time }) => time >= start && time < start + passSeconds);
    if (ground.length) notes.push(strings.ground(ground.map(({ kind }) => kind)));
    if (pass === valleyPass) notes.push(strings.descent);
    for (const { time, shape } of routeCurtains)
      if (time >= start && time < start + passSeconds) notes.push(strings.curtain(shape));
    if (reaper >= start && reaper < start + passSeconds) notes.push(strings.reaper);
    if (twins >= start && twins < start + passSeconds) notes.push(strings.twinReapers);
    return { pass, start, district: section.sector, enemies, notes };
  });
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export const timelineHeader = strings.header;

/** The table cells for one pass, in the order of timelineHeader. */
export function timelineCells(row: TimelineRow) {
  return [
    String(row.pass),
    clock(row.start),
    row.district,
    row.enemies.join(", ") || strings.none,
    row.notes.join(", "),
  ];
}

/** The timeline as a markdown table, ready to paste in chat. */
export function timelineMarkdown(rows: TimelineRow[]) {
  const line = (cells: string[]) => `| ${cells.join(" | ")} |`;
  return [
    line(timelineHeader),
    line(timelineHeader.map(() => "---")),
    ...rows.map((row) => line(timelineCells(row))),
  ].join("\n");
}
