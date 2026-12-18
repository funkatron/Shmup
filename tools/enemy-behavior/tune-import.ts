// Reads the text the game's Tune panel copies ("Surrender tuning, build …"), so the enemy tool can
// show the values Edward set in a flight. Only enemy lines are read; the rest belong to other tools.
import type { EnemyKind } from "../../src/encounters";
import { enemyKinds } from "../../src/tuning";
import {
  enemyBehaviorIds,
  enemyBehaviorNames,
  enemyBehaviorParams,
  type EnemyBehaviorId,
} from "../../src/enemy-tuning";
import { onOffUnit } from "../../src/slider-param";

export type TuneValue = { enemy: EnemyBehaviorId | EnemyKind; key: string; value: number };
export type TuneImport = {
  values: TuneValue[];
  /** Enemy lines the tool could not match, such as a slider renamed since that build. */
  unmatched: string[];
  /** Lines for the fighter, weapons and join passes, which this tool does not show. */
  otherTools: number;
};

const linePrefix = "- ";
const firstNumber = /-?\d+(?:\.\d+)?/;
const onText = "On";
/** "scout size 24 (default 24)" and "scout speed ×1.2 (default ×1)", from `tuningSummary`. */
const kindLine = /^([a-z]+) (size|speed) ×?(-?\d+(?:\.\d+)?) \(default/;
const kindKeys = { size: "width", speed: "speed" } as const;

function readEnemyLine(line: string): TuneValue | null | undefined {
  const id = enemyBehaviorIds.find((candidate) => line.startsWith(`${enemyBehaviorNames[candidate]}: `));
  if (!id) return undefined;
  const rest = line.slice(enemyBehaviorNames[id].length + 2);
  const param = enemyBehaviorParams[id].find((candidate) => rest.startsWith(`${candidate.label}: `));
  if (!param) return null;
  const valueText = rest.slice(param.label.length + 2);
  if (param.unit === onOffUnit) return { enemy: id, key: param.key, value: valueText.startsWith(onText) ? 1 : 0 };
  const number = valueText.match(firstNumber);
  return number ? { enemy: id, key: param.key, value: Number(number[0]) } : null;
}

function readKindLine(line: string): TuneValue | undefined {
  const match = line.match(kindLine);
  if (!match || !enemyKinds.includes(match[1] as EnemyKind)) return undefined;
  return { enemy: match[1] as EnemyKind, key: kindKeys[match[2] as keyof typeof kindKeys], value: Number(match[3]) };
}

/** The enemy values in a Tune panel copy, and what was left out. */
export function parseTuneSummary(text: string): TuneImport {
  const result: TuneImport = { values: [], unmatched: [], otherTools: 0 };
  for (const raw of text.split(/\r?\n/)) {
    const trimmed = raw.trim();
    if (!trimmed.startsWith(linePrefix)) continue;
    const line = trimmed.slice(linePrefix.length);
    const kindValue = readKindLine(line);
    if (kindValue) {
      result.values.push(kindValue);
      continue;
    }
    const enemyValue = readEnemyLine(line);
    if (enemyValue) result.values.push(enemyValue);
    else if (enemyValue === null) result.unmatched.push(line);
    else result.otherTools++;
  }
  return result;
}
