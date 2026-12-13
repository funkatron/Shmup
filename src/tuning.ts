// Playtest tuning: enemy sizes, speeds and join passes that Edward can change on the iPad with
// ?tune, save on the device, and copy as text to paste in chat. Without ?tune the game uses the
// defaults, so the tuned values never leak into normal play.
import { defaultJoins, enemyWidths, type EnemyKind, type Joins } from "./encounters";

export type Tuning = {
  /** Drawn width of each enemy, in playfield pixels. */
  widths: Record<EnemyKind, number>;
  /** How fast each enemy flies its path, as a multiple of its designed speed. */
  speeds: Record<EnemyKind, number>;
  joins: Joins;
};

export const enemyKinds = Object.keys(enemyWidths) as EnemyKind[];
export const joinKeys = Object.keys(defaultJoins) as (keyof Joins)[];
export const valleyJoinKeys: (keyof Joins)[] = ["valleyStalkers", "valleyFull"];

export const defaultTuning: Tuning = {
  widths: { ...enemyWidths },
  speeds: Object.fromEntries(enemyKinds.map((kind) => [kind, 1])) as Record<EnemyKind, number>,
  joins: { ...defaultJoins },
};

// Speeds stay at or above 0.75 so the slowest stalker wave and striker squadron still leave the
// screen before the next one starts. The opening stays clear of the valley, and the valley's
// build-up stays inside the Lower Valley.
export const tuningLimits = {
  width: { min: 12, max: 96, step: 2 },
  speed: { min: 0.75, max: 2, step: 0.05 },
  openingJoin: { min: 0, max: 10, step: 1 },
  valleyJoin: { min: 1, max: 5, step: 1 },
};

export const tuningStorageKey = "shmup.tuning";

export function joinLimits(key: keyof Joins) {
  return valleyJoinKeys.includes(key) ? tuningLimits.valleyJoin : tuningLimits.openingJoin;
}

const clamp = (value: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, value));
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function readGroup<K extends string>(
  saved: unknown,
  defaults: Record<K, number>,
  limitsFor: (key: K) => { min: number; max: number },
  round: (value: number) => number = (value) => value,
): Record<K, number> {
  const group = { ...defaults };
  if (!isRecord(saved)) return group;
  for (const key of Object.keys(defaults) as K[]) {
    const value = saved[key];
    if (typeof value === "number" && Number.isFinite(value)) group[key] = clamp(round(value), limitsFor(key));
  }
  return group;
}

/** Reads tuning saved as JSON. Missing, malformed or out-of-range values fall back or clamp. */
export function readTuning(text: string | null): Tuning {
  let saved: unknown;
  try {
    saved = text === null ? null : JSON.parse(text);
  } catch {
    // Unreadable saved text means the defaults.
    saved = null;
  }
  const record = isRecord(saved) ? saved : {};
  return {
    widths: readGroup(record.widths, defaultTuning.widths, () => tuningLimits.width),
    speeds: readGroup(record.speeds, defaultTuning.speeds, () => tuningLimits.speed),
    joins: readGroup(record.joins, defaultTuning.joins, joinLimits, Math.round),
  };
}

const joinNames: Record<keyof Joins, string> = {
  raider: "raider joins pass",
  carrier: "carrier joins pass",
  frigate: "frigate joins pass",
  strikers: "strikers join pass",
  fullScouts: "full scout flights join pass",
  valleyStalkers: "valley stalkers and roof guns join pass",
  valleyFull: "valley full script joins pass",
};

/** The short text Edward pastes in chat: the build, then each value that differs from its default. */
export function tuningSummary(tuning: Tuning, commit: string) {
  const changes = [
    ...enemyKinds
      .filter((kind) => tuning.widths[kind] !== defaultTuning.widths[kind])
      .map((kind) => `${kind} size ${tuning.widths[kind]} (default ${defaultTuning.widths[kind]})`),
    ...enemyKinds
      .filter((kind) => tuning.speeds[kind] !== defaultTuning.speeds[kind])
      .map((kind) => `${kind} speed ×${tuning.speeds[kind]} (default ×${defaultTuning.speeds[kind]})`),
    ...joinKeys
      .filter((key) => tuning.joins[key] !== defaultTuning.joins[key])
      .map((key) => `${joinNames[key]} ${tuning.joins[key]} (default ${defaultTuning.joins[key]})`),
  ];
  const heading = changes.length ? "Changed:" : "Changed: none";
  return [`Surrender tuning, build ${commit}`, heading, ...changes.map((change) => `- ${change}`)].join("\n");
}
