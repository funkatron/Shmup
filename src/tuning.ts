// Playtest tuning: enemy sizes, speeds and join passes, plus the fighter's starting loadout and an
// invulnerable switch, that Edward can change on the iPad with ?tune, save on the device, and copy
// as text to paste in chat. Without ?tune the game uses the defaults, so the tuned values never
// leak into normal play.
import { defaultJoins, defaultSpeeds, enemyWidths, type EnemyKind, type Joins } from "./encounters";
import { maxWeaponLevel } from "./rules";
import { saveKeys } from "./save";
import {
  changedWeaponParams,
  defaultWeaponValues,
  weaponIds,
  weaponParams,
  weaponValueText,
  type WeaponId,
  type WeaponValues,
} from "./weapon-tuning";
import {
  changedEnemyParams,
  defaultEnemyValues,
  enemyBehaviorIds,
  enemyBehaviorNames,
  enemyBehaviorParams,
  type EnemyBehaviorId,
} from "./enemy-tuning";
import { changedFighterParams, defaultFighterValues, fighterParams } from "./fighter-tuning";
import { changedSurvivalParams, defaultSurvivalValues, survivalGroup, survivalParams } from "./survival";
import { changedSoundParams, defaultSoundValues, soundGroup, soundParams } from "./sound-levels";
import { sliderValueText, type SliderValues } from "./slider-param";

/** The fighter's weapons: cannon and missile levels, and how many drones fly with it. */
export type Loadout = { cannon: number; missiles: number; drones: number };

export type Tuning = {
  /** Drawn width of each enemy, in playfield pixels. */
  widths: Record<EnemyKind, number>;
  /** How fast each enemy flies its path, as a multiple of its designed speed. */
  speeds: Record<EnemyKind, number>;
  joins: Joins;
  /** The loadout every flight starts with. */
  loadout: Loadout;
  /** Hits still flash and count, but cost the fighter nothing. */
  invulnerable: boolean;
  /** Draws the hit areas over the flight, for checking collisions by eye (issue #48). */
  hitAreas: boolean;
  /** The fighter's hit radius and gear speeds (src/fighter-tuning.ts). */
  fighter: SliderValues;
  /** Lives, safe time and enemy shot speed (src/survival.ts). */
  survival: SliderValues;
  /** How loud enemy fire and hits on the fighter are (src/sound-levels.ts). */
  sound: SliderValues;
  /** Every value the weapons tool can change, in that tool's units (src/weapon-tuning.ts). */
  weapons: Record<WeaponId, WeaponValues>;
  /** Enemy behavior values from the enemy behavior tool (src/enemy-tuning.ts); apply on restart. */
  enemies: Record<EnemyBehaviorId, SliderValues>;
};

export const enemyKinds = Object.keys(enemyWidths) as EnemyKind[];
export const joinKeys = Object.keys(defaultJoins) as (keyof Joins)[];
export const valleyJoinKeys: (keyof Joins)[] = ["valleyReaper", "valleyStalkers", "valleyFull"];
export const loadoutKeys: (keyof Loadout)[] = ["cannon", "missiles", "drones"];

/** A new flight's loadout: cannon at level 1, no missiles, no drones. */
export const defaultLoadout: Loadout = { cannon: 1, missiles: 0, drones: 0 };
/** Everything at the top level: what `?loadout=max` starts with. */
export const fullLoadout: Loadout = { cannon: maxWeaponLevel, missiles: maxWeaponLevel, drones: maxWeaponLevel };

export const defaultTuning: Tuning = {
  widths: { ...enemyWidths },
  speeds: { ...defaultSpeeds },
  joins: { ...defaultJoins },
  loadout: { ...defaultLoadout },
  invulnerable: false,
  hitAreas: false,
  fighter: defaultFighterValues(),
  survival: defaultSurvivalValues(),
  sound: defaultSoundValues(),
  weapons: defaultWeaponValues(),
  enemies: defaultEnemyValues(),
};

// Speeds stay at or above 0.75 so the slowest stalker wave and striker squadron still leave the
// screen before the next one starts. The opening stays clear of the valley, and the valley's
// build-up stays inside the Lower Valley.
export const tuningLimits = {
  width: { min: 12, max: 96, step: 2 },
  speed: { min: 0.75, max: 2, step: 0.05 },
  openingJoin: { min: 0, max: 10, step: 1 },
  valleyJoin: { min: 1, max: 5, step: 1 },
  // The cannon always fires, so its lowest level is 1.
  cannon: { min: 1, max: maxWeaponLevel, step: 1 },
  missiles: { min: 0, max: maxWeaponLevel, step: 1 },
  drones: { min: 0, max: maxWeaponLevel, step: 1 },
};

export const tuningStorageKey = saveKeys.tuning;

export function joinLimits(key: keyof Joins) {
  return valleyJoinKeys.includes(key) ? tuningLimits.valleyJoin : tuningLimits.openingJoin;
}

export const loadoutLimits = (key: keyof Loadout) => tuningLimits[key];

/** The loadout a flight starts with: everything with `?loadout=max`, otherwise the tuned loadout. */
export function startingLoadout(loadoutParam: string | null, tuning: Tuning): Loadout {
  return loadoutParam === "max" ? { ...fullLoadout } : { ...tuning.loadout };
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

function readWeapons(saved: unknown): Tuning["weapons"] {
  const record = isRecord(saved) ? saved : {};
  return Object.fromEntries(
    weaponIds.map((id) => {
      const limits = new Map(weaponParams[id].map((q) => [q.key, q]));
      return [id, readGroup(record[id], defaultTuning.weapons[id], (key) => limits.get(key)!)];
    }),
  ) as Tuning["weapons"];
}

function readFighter(saved: unknown): Tuning["fighter"] {
  const limits = new Map(fighterParams.map((q) => [q.key, q]));
  return readGroup(saved, defaultTuning.fighter, (key) => limits.get(key)!);
}

function readSurvival(saved: unknown): Tuning["survival"] {
  const limits = new Map(survivalParams.map((q) => [q.key, q]));
  return readGroup(saved, defaultTuning.survival, (key) => limits.get(key)!);
}

function readSound(saved: unknown): Tuning["sound"] {
  const limits = new Map(soundParams.map((q) => [q.key, q]));
  return readGroup(saved, defaultTuning.sound, (key) => limits.get(key)!);
}

function readEnemies(saved: unknown): Tuning["enemies"] {
  const record = isRecord(saved) ? saved : {};
  return Object.fromEntries(
    enemyBehaviorIds.map((id) => {
      const limits = new Map(enemyBehaviorParams[id].map((q) => [q.key, q]));
      return [id, readGroup(record[id], defaultTuning.enemies[id], (key) => limits.get(key)!)];
    }),
  ) as Tuning["enemies"];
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
    loadout: readGroup(record.loadout, defaultTuning.loadout, loadoutLimits, Math.round),
    invulnerable: record.invulnerable === true,
    hitAreas: record.hitAreas === true,
    fighter: readFighter(record.fighter),
    survival: readSurvival(record.survival),
    sound: readSound(record.sound),
    weapons: readWeapons(record.weapons),
    enemies: readEnemies(record.enemies),
  };
}

const joinNames: Record<keyof Joins, string> = {
  raider: "raider joins pass",
  carrier: "carrier joins pass",
  frigate: "frigate joins pass",
  strikers: "strikers join pass",
  fullScouts: "full scout flights join pass",
  valleyReaper: "valley Reaper joins pass",
  valleyStalkers: "valley stalkers and roof guns join pass",
  valleyFull: "valley full script joins pass",
};

const loadoutNames: Record<keyof Loadout, string> = {
  cannon: "cannon level",
  missiles: "missile level",
  drones: "drones",
};

export const weaponNames: Record<WeaponId, string> = {
  missiles: "Missiles",
  cannon: "Cannon",
  drones: "Drone lasers",
};

export const fighterName = "Fighter";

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
    ...loadoutKeys
      .filter((key) => tuning.loadout[key] !== defaultTuning.loadout[key])
      .map((key) => `${loadoutNames[key]} ${tuning.loadout[key]} (default ${defaultTuning.loadout[key]})`),
    ...(tuning.invulnerable ? ["invulnerable on (default off)"] : []),
    ...(tuning.hitAreas ? ["hit areas shown (default hidden)"] : []),
    ...changedFighterParams(tuning.fighter).map((q) => {
      const now = sliderValueText(q, tuning.fighter[q.key]);
      return `${fighterName}: ${q.label}: ${now} (default ${sliderValueText(q, q.def)})`;
    }),
    ...changedSurvivalParams(tuning.survival).map((q) => {
      const now = sliderValueText(q, tuning.survival[q.key]);
      return `${survivalGroup}: ${q.label}: ${now} (default ${sliderValueText(q, q.def)})`;
    }),
    ...changedSoundParams(tuning.sound).map((q) => {
      const now = sliderValueText(q, tuning.sound[q.key]);
      return `${soundGroup}: ${q.label}: ${now} (default ${sliderValueText(q, q.def)})`;
    }),
    ...weaponIds.flatMap((id) =>
      changedWeaponParams(id, tuning.weapons[id]).map((q) => {
        const now = weaponValueText(q, tuning.weapons[id][q.key]);
        return `${weaponNames[id]}: ${q.label}: ${now} (default ${weaponValueText(q, q.def)})`;
      }),
    ),
    ...enemyBehaviorIds.flatMap((id) =>
      changedEnemyParams(id, tuning.enemies[id]).map((q) => {
        const now = sliderValueText(q, tuning.enemies[id][q.key]);
        return `${enemyBehaviorNames[id]}: ${q.label}: ${now} (default ${sliderValueText(q, q.def)})`;
      }),
    ),
  ];
  const heading = changes.length ? "Changed:" : "Changed: none";
  return [`Surrender tuning, build ${commit}`, heading, ...changes.map((change) => `- ${change}`)].join("\n");
}
