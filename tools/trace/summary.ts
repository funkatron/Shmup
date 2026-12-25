// The combat summary's arithmetic and layout: turns the per-frame samples of one flight into its
// numbers, and prints the flights as a table. It knows nothing of the game or the browser;
// tools/trace/trace.mjs flies the real game and reads the samples from the scene.

/** A heavy target (the patrol Warden or the Super Warden) as the scene holds it after a frame. */
export type HeavySample = { onScreen: boolean; hp: number };

/** What one simulated frame left behind. */
export type FrameSample = {
  /** Enemy shots and missiles inside the playfield. */
  shots: number;
  /** Hits the fighter has taken since the flight began, terrain hits included. */
  hitsTaken: number;
  /** How many of those hits were terrain. */
  terrainHits: number;
  /** Drones flying. */
  drones: number;
  /** The heavy target the flight watches, or null where it watches none. */
  heavy: HeavySample | null;
};

/** One arrival of a heavy target: how long it was out, and whether it was destroyed. */
export type Fight = { seconds: number; killed: boolean };

/** One flight's numbers. */
export type RunSummary = {
  peakShots: number;
  hitsTaken: number;
  terrainHits: number;
  /** Drones still flying when the flight ended. */
  dronesLeft: number;
  fights: Fight[];
};

/** One line of the table: a district or the boss, with one flight for each loadout. */
export type SummaryRow = { name: string; seconds: number; target: string | null; runs: RunSummary[] };

const notApplicable = "-";
const notKilledMark = ">";
const secondsDecimals = 1;
const columnGap = "  ";
const groupGap = " | ";
const tableText = {
  row: "row",
  seconds: "sim s",
  target: "heavy target",
  peak: "peak",
  hits: "hits",
  drones: "drones",
  kill: "kill s",
  terrain: "terrain hits within hits: ",
};

/**
 * Each arrival of the heavy target, in order. A fight runs from the frame the target arrives to the
 * frame it is gone; it was killed if it left with no hit points, and otherwise it flew away or the
 * flight ended first.
 */
export function heavyFights(samples: readonly FrameSample[], frameSeconds: number): Fight[] {
  const fights: Fight[] = [];
  let arrived = -1;
  samples.forEach(({ heavy }, index) => {
    const out = heavy !== null && heavy.onScreen;
    if (arrived < 0) {
      if (out) arrived = index;
      return;
    }
    if (out) return;
    fights.push({ seconds: (index - arrived) * frameSeconds, killed: heavy !== null && heavy.hp <= 0 });
    arrived = -1;
  });
  if (arrived >= 0) fights.push({ seconds: (samples.length - arrived) * frameSeconds, killed: false });
  return fights;
}

/** One flight's numbers from its frames, each `frameSeconds` long. */
export function summarizeRun(samples: readonly FrameSample[], frameSeconds: number): RunSummary {
  const last = samples.at(-1);
  return {
    peakShots: samples.reduce((peak, sample) => Math.max(peak, sample.shots), 0),
    hitsTaken: last?.hitsTaken ?? 0,
    terrainHits: last?.terrainHits ?? 0,
    dronesLeft: last?.drones ?? 0,
    fights: heavyFights(samples, frameSeconds),
  };
}

/** The kill-time cell: each fight's seconds, marked where the target was not killed; a dash for no fight. */
export function formatFights(fights: readonly Fight[]): string {
  if (!fights.length) return notApplicable;
  return fights
    .map(({ seconds, killed }) => (killed ? "" : notKilledMark) + seconds.toFixed(secondsDecimals))
    .join(" ");
}

type Column = { title: string; cells: string[]; numeric: boolean };

/** A column's lines, title first, padded to its widest entry; numbers sit against the right edge. */
function alignedColumn({ title, cells, numeric }: Column): string[] {
  const entries = [title, ...cells];
  const width = Math.max(...entries.map((entry) => entry.length));
  return entries.map((entry) => (numeric ? entry.padStart(width) : entry.padEnd(width)));
}

/** Columns side by side: one line for the titles, then one for each row. */
function besideEachOther(columns: Column[]): string[] {
  const aligned = columns.map(alignedColumn);
  return aligned[0].map((_, line) => aligned.map((column) => column[line]).join(columnGap));
}

/**
 * The table for one scripted fighter: a title line, the loadout names over their columns, the
 * column titles, one line per row, and last the terrain hits of any row that took some.
 */
export function formatTable(title: string, loadouts: readonly string[], rows: readonly SummaryRow[]): string {
  const lead = besideEachOther([
    { title: tableText.row, cells: rows.map((row) => row.name), numeric: false },
    { title: tableText.seconds, cells: rows.map((row) => String(row.seconds)), numeric: true },
    { title: tableText.target, cells: rows.map((row) => row.target ?? notApplicable), numeric: false },
  ]);
  const groups = loadouts.map((_, index) =>
    besideEachOther([
      { title: tableText.peak, cells: rows.map((row) => String(row.runs[index].peakShots)), numeric: true },
      { title: tableText.hits, cells: rows.map((row) => String(row.runs[index].hitsTaken)), numeric: true },
      { title: tableText.drones, cells: rows.map((row) => String(row.runs[index].dronesLeft)), numeric: true },
      { title: tableText.kill, cells: rows.map((row) => formatFights(row.runs[index].fights)), numeric: false },
    ]),
  );
  // The titles of the lead columns share a line with the loadout names, so the table has two heading lines.
  const [leadTitles, ...leadRows] = lead;
  const names = loadouts.map((name, index) => name.padEnd(groups[index][0].length));
  const lines = [
    [leadTitles, ...names],
    ["".padEnd(leadTitles.length), ...groups.map((group) => group[0])],
    ...leadRows.map((line, row) => [line, ...groups.map((group) => group[row + 1])]),
  ].map((parts) => parts.join(groupGap).trimEnd());
  const terrain = rows
    .filter((row) => row.runs.some((run) => run.terrainHits > 0))
    .map((row) => row.name + " " + row.runs.map((run) => run.terrainHits).join(", "));
  return [title, ...lines, ...(terrain.length ? [tableText.terrain + terrain.join("; ")] : [])].join("\n");
}
