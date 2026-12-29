// The combat summary's arithmetic, layout and wording: turns the per-frame samples of one flight
// into its numbers, and prints the flights as tables under a header that says how they were flown.
// It knows nothing of the game or the browser; tools/trace/trace.mjs flies the real game, reads the
// samples from the scene and hands over the facts the header states.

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
  /** What is flying: the scene's crowdSample(). */
  crowd: Crowd;
};

/** Enemy ships inside the playfield, the kinds of ship among them, and how many are patrol Wardens or Reapers. */
export type Crowd = { ships: number; kinds: number; heavies: number };

/** How crowded one flight was. */
export type CrowdSummary = {
  /** The most ships in one frame. */
  peakShips: number;
  /** The share of frames, from 0 to 1, with `crowdedKinds` or more kinds of ship. */
  crowdedShare: number;
  /** The most patrol Wardens and Reapers in one frame. */
  peakHeavies: number;
  /** For each arrival of the heavy target, the other ships flying in that frame. */
  othersAtArrival: number[];
};

/** A frame counts as crowded from this many kinds of ship (Edward, 2026-12-28, issue #203). */
export const crowdedKinds = 4;

/**
 * One arrival of a heavy target: how long it was out, whether it was destroyed, and the drones
 * flying in the frame it arrived and in the frame the fight ended.
 */
export type Fight = { seconds: number; killed: boolean; dronesAtArrival: number; dronesAtEnd: number };

/** One flight's numbers. */
export type RunSummary = {
  peakShots: number;
  hitsTaken: number;
  terrainHits: number;
  /** Drones still flying when the flight ended. */
  dronesLeft: number;
  fights: Fight[];
  crowd: CrowdSummary;
};

/**
 * One line of the table: a district or the boss, with one flight for each loadout. `seconds` is how
 * long each flight lasts, or the longest it may last where the flights end at the kill.
 */
export type SummaryRow = {
  name: string;
  seconds: number;
  endsAtKill: boolean;
  target: string | null;
  runs: RunSummary[];
};

/** One scripted fighter's table. */
export type SummarySection = { title: string; rows: readonly SummaryRow[] };

/** What the header states about how the flights were flown; tools/trace/trace.mjs measures or sets each. */
export type SummaryFacts = {
  commit: string;
  seed: number;
  frameSeconds: number;
  viewport: { width: number; height: number };
  /** The longest a flight that ends at the kill may last. */
  bossLimitSeconds: number;
  /** The drones' formation. */
  formation: string;
  /** Where the parked fighter stays. */
  parkedAt: { x: number; y: number };
  /** The weaving fighter's speed in px/s, how far it turns from where it arrives, and the x it flew between. */
  weave: { speed: number; reach: number; left: number; right: number };
};

/** The names the flights and the table share, so tools/trace/trace.mjs and the header use one spelling. */
export const summaryNames = {
  fighters: { parked: "Parked fighter", weaving: "Weaving fighter" },
  targets: { patrol: "patrol Warden", boss: "Super Warden" },
  bossRow: "Boss",
  loadout: (level: number) => `loadout ${level}`,
};

const notApplicable = "-";
const notKilledMark = ">";
const limitMark = "<=";
const dronesMark = "@";
const dronesLostMark = "-";
const secondsDecimals = 1;
const measureDecimals = 1;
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
  crowding: "crowding",
  crowded: `${crowdedKinds}+ kinds`,
  ships: "ships",
  heavies: "heavies",
  atArrival: "at arrival",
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
    fights.push({
      seconds: (index - arrived) * frameSeconds,
      killed: heavy !== null && heavy.hp <= 0,
      dronesAtArrival: samples[arrived].drones,
      dronesAtEnd: samples[index].drones,
    });
    arrived = -1;
  });
  if (arrived >= 0) {
    fights.push({
      seconds: (samples.length - arrived) * frameSeconds,
      killed: false,
      dronesAtArrival: samples[arrived].drones,
      dronesAtEnd: samples[samples.length - 1].drones,
    });
  }
  return fights;
}

/** How crowded a flight was, from its frames. */
export function summarizeCrowd(samples: readonly FrameSample[]): CrowdSummary {
  const crowded = samples.filter((sample) => sample.crowd.kinds >= crowdedKinds).length;
  const arrivals = samples.filter((sample, index) => sample.heavy?.onScreen && !samples[index - 1]?.heavy?.onScreen);
  return {
    peakShips: samples.reduce((peak, sample) => Math.max(peak, sample.crowd.ships), 0),
    crowdedShare: samples.length ? crowded / samples.length : 0,
    peakHeavies: samples.reduce((peak, sample) => Math.max(peak, sample.crowd.heavies), 0),
    // The heavy itself is one of the ships once it is inside the playfield.
    othersAtArrival: arrivals.map((sample) => sample.crowd.ships - Math.min(1, sample.crowd.heavies)),
  };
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
    crowd: summarizeCrowd(samples),
  };
}

/** The drones that flew a fight: the count at its arrival, and the count at its end where that differs. */
function formatDrones({ dronesAtArrival, dronesAtEnd }: Fight): string {
  const lost = dronesAtEnd === dronesAtArrival ? "" : dronesLostMark + dronesAtEnd;
  return dronesMark + dronesAtArrival + lost;
}

/**
 * The kill-time cell: each fight's seconds, marked where the target was not killed, with the drones
 * that flew it; a dash for no fight.
 */
export function formatFights(fights: readonly Fight[]): string {
  if (!fights.length) return notApplicable;
  return fights
    .map((fight) => (fight.killed ? "" : notKilledMark) + fight.seconds.toFixed(secondsDecimals) + formatDrones(fight))
    .join(" ");
}

/** The seconds cell: a row whose flights end at the kill shows its seconds as a limit. */
function formatSeconds({ seconds, endsAtKill }: { seconds: number; endsAtKill: boolean }): string {
  return (endsAtKill ? limitMark : "") + seconds;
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
    { title: tableText.seconds, cells: rows.map(formatSeconds), numeric: true },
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

/**
 * The crowding table for one scripted fighter: for each loadout, the share of the flight with
 * `crowdedKinds` or more kinds of ship, the most ships and the most heavies at once, and the other
 * ships flying as each heavy target arrived.
 */
export function formatCrowding(title: string, loadouts: readonly string[], rows: readonly SummaryRow[]): string {
  const percent = (share: number) => Math.round(share * 100) + "%";
  const lead = besideEachOther([{ title: tableText.row, cells: rows.map((row) => row.name), numeric: false }]);
  const groups = loadouts.map((_, index) => {
    const crowds = rows.map((row) => row.runs[index].crowd);
    return besideEachOther([
      { title: tableText.crowded, cells: crowds.map((crowd) => percent(crowd.crowdedShare)), numeric: true },
      { title: tableText.ships, cells: crowds.map((crowd) => String(crowd.peakShips)), numeric: true },
      { title: tableText.heavies, cells: crowds.map((crowd) => String(crowd.peakHeavies)), numeric: true },
      {
        title: tableText.atArrival,
        cells: crowds.map((crowd) => crowd.othersAtArrival.join(" ") || notApplicable),
        numeric: false,
      },
    ]);
  });
  const [leadTitles, ...leadRows] = lead;
  const names = loadouts.map((name, index) => name.padEnd(groups[index][0].length));
  const lines = [
    [leadTitles, ...names],
    ["".padEnd(leadTitles.length), ...groups.map((group) => group[0])],
    ...leadRows.map((line, row) => [line, ...groups.map((group) => group[row + 1])]),
  ].map((parts) => parts.join(groupGap).trimEnd());
  return [`${title}, ${tableText.crowding}`, ...lines].join("\n");
}

/** A measured value as the header prints it: to one decimal place, with no trailing zero. */
function rounded(value: number): string {
  const scale = 10 ** measureDecimals;
  return String(Math.round(value * scale) / scale);
}

/**
 * The header over the tables: what was measured, exactly what the scripted fighters did and what
 * was held fixed, then what each column and mark means. Lines that continue a statement are indented.
 */
export function formatHeader(facts: SummaryFacts): string {
  const { commit, seed, frameSeconds, viewport, bossLimitSeconds, formation, parkedAt, weave } = facts;
  const { fighters, targets, bossRow } = summaryNames;
  const limit = formatSeconds({ seconds: bossLimitSeconds, endsAtKill: true });
  // Out to one turning point, back through the middle to the other, and back to the middle.
  const weavePeriod = (4 * weave.reach) / weave.speed;
  return [
    "Surrender combat summary",
    `commit ${commit} | seed ${seed} | frame step 1/${Math.round(1 / frameSeconds)} s | ` +
      `headless Chromium at ${viewport.width} x ${viewport.height}`,
    "Seed: it seeds Math.random, which the game's combat does not read today (only explosion debris",
    "  and sound do), so another seed prints the same table. Every cell is one flight: a single sample",
    "  with no spread. To see a spread, vary the weave's reach or where the fighter parks, not the seed.",
    `Simulated seconds per row: the ${tableText.seconds} column. A district row flies the whole district from its`,
    `  practice link (?encounter=...). The ${bossRow} row ends when the ${targets.boss} is destroyed, or after`,
    `  ${bossLimitSeconds} s, so it prints "${limit}": its ${tableText.peak} and ${tableText.hits} cover only the seconds until the kill (its`,
    `  ${tableText.kill}, plus any wait for the target to arrive), which differ from loadout to loadout.`,
    "Loadout N: cannon N, missiles N and N drones, set through the scene's setLoadout as the fighter",
    "  arrives. Pickups are removed as they drop, so a loadout never grows and a lost drone is not",
    "  replaced. Drones number N only at the start: they are lost in combat, so even the first heavy",
    `  target of a row can be fought with fewer, or with none. ${tableText.kill} gives the count for each fight.`,
    `  The drones fly the ${formation} formation.`,
    `${fighters.parked}: stays where it arrives (x ${rounded(parkedAt.x)}, y ${rounded(parkedAt.y)}) and holds the cannon and missile buttons`,
    "  of a simulated controller for the whole flight. It never dodges.",
    `${fighters.weaving}: holds the same buttons and flies left and right at full speed (${weave.speed} px/s), turning`,
    `  ${weave.reach} px to each side of where it arrives: x ${rounded(weave.left)} to ${rounded(weave.right)} and back every ${rounded(weavePeriod)} s. It reacts to nothing.`,
    `${tableText.peak}: the most enemy shots and missiles inside the playfield in one frame.`,
    `${tableText.hits}: hits the fighter took, terrain included.`,
    `${tableText.drones}: drones still flying when the flight ended, out of the loadout's N.`,
    `${tableText.kill}: seconds from each arrival of the ${tableText.target} to its destruction, then "${dronesMark}" and the drones`,
    `  flying when it arrived. Where drones were lost during the fight, "${dronesLostMark}" and the drones left when it`,
    `  ended follow. "${notKilledMark}" marks a target that was not destroyed in that many seconds on screen. A lone`,
    `  "${notApplicable}" means none arrived.`,
    `The ${tableText.crowding} tables count enemy ships inside the playfield, without roof guns or the ${targets.boss}.`,
    `  ${tableText.crowded}: the share of the flight with ${crowdedKinds} or more kinds of ship flying. ${tableText.ships}: the most at once.`,
    `  ${tableText.heavies}: the most patrol Wardens and Reapers at once. ${tableText.atArrival}: the other ships flying in the`,
    `  frame each ${tableText.target} arrived.`,
  ].join("\n");
}

/** Everything the summary prints: the header, then each scripted fighter's table under a blank line. */
export function formatSummary(
  facts: SummaryFacts,
  loadouts: readonly string[],
  sections: readonly SummarySection[],
): string {
  const tables = sections.flatMap((section) => [
    formatTable(section.title, loadouts, section.rows),
    formatCrowding(section.title, loadouts, section.rows),
  ]);
  return [formatHeader(facts), ...tables].join("\n\n");
}
