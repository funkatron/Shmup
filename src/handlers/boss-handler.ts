import type Phaser from "phaser";
import type { EnemyHandler } from "../enemy-handler";
import type { FlightContext } from "../flight-context";
import type { Cue } from "../impact";
import { superWardenRules } from "../super-warden";

/** Points for downing the Super Warden. */
export const bossKillScore = 10000;
/** How far either side of the Super Warden's centre its two extra bursts go off. */
const defeatBurstOffset = 31;
/** Lets the final phosphor detonation finish before the debrief appears. */
const debriefDelayMs = 5220;
/** The debrief types out this many characters per step, one step every `debriefTypeMs`. */
const debriefTypeChars = 6;
const debriefTypeMs = 20;

/** The Super Warden's hull at each quarter of its hit points lost, and the cue it sounds on reaching it. */
const wardenStages = [
  { texture: "warden", cue: null },
  { texture: "warden-cracked", cue: "wingCrack" },
  { texture: "warden-breached", cue: "wingBreach" },
  { texture: "warden-critical", cue: "coreRupture" },
] as const;

/** The debrief's text, kept together for later localization. */
const debriefText = {
  stage: "MERIDIAN CLEAR",
  kills: "ENEMIES DESTROYED",
  weapons: "WEAPON HITS / FIRED",
  chips: "Power-ups   ",
  hitsTaken: "Hits taken  ",
  terrainHits: "Terrain hits ",
};
/** The kill classes the debrief lists, in order. */
const debriefClasses = [
  "scout",
  "raider",
  "frigate",
  "carrier",
  "patrol",
  "striker",
  "stalker",
  "bastion",
  "building",
  "reaper",
  "boss",
];
const debriefWeapons = ["cannon", "missiles", "beams"] as const;

type WeaponTally = { fired: number; hits: number };
/** The flight's tallies the debrief reports. */
export type FlightTally = {
  chips: number;
  hitsTaken: number;
  terrainHits: number;
  killsByClass: Record<string, number>;
} & Record<(typeof debriefWeapons)[number], WeaponTally>;

/** The scene's services the Super Warden needs beyond those every enemy shares. */
export type BossContext = FlightContext & {
  /** True in the attract demo, which restarts instead of showing the debrief. */
  readonly demo: boolean;
  readonly score: number;
  readonly stats: FlightTally;
  /** Plays a combat audio cue. */
  cue(kind: Cue): void;
  /** A small hit burst at (`x`, `y`). */
  burst(x: number, y: number): void;
  /** Removes every enemy shot and missile and stops the flight: nothing is left to fight. */
  clearField(): void;
  /** Runs `then` after `ms` milliseconds of scene time. */
  after(ms: number, then: () => void): void;
};

/** The debrief's report: kills by class, then each weapon's hits and shots, then the other tallies. */
export function debriefReport(stats: FlightTally) {
  return [
    debriefText.kills,
    ...debriefClasses.map((kind) => kind.padEnd(12) + (stats.killsByClass[kind] ?? 0)),
    "",
    debriefText.weapons,
    ...debriefWeapons.map((kind) => {
      const weapon = stats[kind];
      return (
        kind.padEnd(12) +
        weapon.hits +
        "/" +
        weapon.fired +
        (weapon.fired ? " (" + Math.round((100 * weapon.hits) / weapon.fired) + "%)" : "")
      );
    }),
    "",
    debriefText.chips + stats.chips,
    debriefText.hitsTaken + stats.hitsTaken,
    debriefText.terrainHits + stats.terrainHits,
  ].join("\n");
}

/**
 * The Super Warden's sprite, hit points, meter and beam ink, and its hit: each quarter of its hit
 * points lost shows a more damaged hull with its cue, and downing it ends the flight with the debrief.
 */
export class BossHandler implements EnemyHandler {
  /** Set by the scene when it creates the Super Warden's sprite and inks. */
  sprite!: Phaser.GameObjects.Image;
  meter!: Phaser.GameObjects.Graphics;
  beam!: Phaser.GameObjects.Graphics;
  /** Filled when the Super Warden appears. */
  hp = 0;

  owns(actor: Phaser.GameObjects.Image) {
    return actor === this.sprite;
  }

  hit(actor: Phaser.GameObjects.Image, damage: number, context: BossContext) {
    if (!this.owns(actor)) return;
    this.hp -= damage;
    if (this.hp > 0) {
      const stage = Math.floor(4 * (1 - this.hp / superWardenRules.hp));
      const { texture, cue } = wardenStages[stage];
      if (this.sprite.texture.key.replace(/-flash$/, "") !== texture) {
        this.sprite.setTexture(texture);
        if (cue) context.cue(cue);
        context.cue("superGrowl");
      }
      context.flashHull(this.sprite, texture);
    }
    if (this.hp <= 0) this.defeat(context);
  }

  private defeat(context: BossContext) {
    const { x, y } = this.sprite;
    context.addScore(bossKillScore);
    context.countWarden();
    this.sprite.setVisible(false);
    this.meter.clear();
    this.beam.clear();
    context.explode(x, y, "carrier", "boss");
    context.burst(x - defeatBurstOffset, y);
    context.burst(x + defeatBurstOffset, y);
    context.clearField();
    context.after(debriefDelayMs, () => {
      if (context.demo) location.reload();
      else showDebrief(context);
    });
  }
}

function showDebrief(context: BossContext) {
  document.getElementById("stage")!.textContent = debriefText.stage;
  const result = document.getElementById("result")!;
  result.hidden = false;
  result.querySelector("output")!.textContent = String(context.score).padStart(6, "0");
  const report = result.querySelector("pre")!;
  const text = debriefReport(context.stats);
  let shown = 0;
  const type = () => {
    report.textContent = text.slice(0, (shown += debriefTypeChars));
    if (shown < text.length) context.after(debriefTypeMs, type);
  };
  type();
}
