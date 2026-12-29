import type Phaser from "phaser";
import { beamDelta, beamOutline, beamWidthAt, wardenCoreShare, wardenNoseDepth } from "../beam-delta";
import { arcadeDisplay } from "../arcade-display";
import { coreArea, type EnemyHandler } from "../enemy-handler";
import type { FlightContext } from "../flight-context";
import { debriefTyped, flyAgainHref } from "../fly-again";
import { hullHit, hullScale, superWardenStages } from "../hull-art";
import { districtStarts } from "../meridian";
import {
  drawSuperWardenParts,
  superWardenDrawnWidth,
  superWardenMouth,
  superWardenTurrets,
  turnTurret,
  turretRest,
} from "../super-warden-art";
import {
  newSuperWardenState,
  stepSuperWarden,
  superWardenEntrySeconds,
  superWardenHealth,
  superWardenMuzzleShare,
  superWardenNose,
  superWardenOpen,
  superWardenRules,
  podLaunches,
  turretShots,
  type SuperWardenStep,
  type TurretShot,
} from "../super-warden";
import type { RunEnd } from "../survival";

/** Points for downing the Super Warden. */
export const bossKillScore = 10000;
/** The Super Warden's drawn hull width, in playfield pixels. */
export const superWardenWidth = superWardenDrawnWidth;
/** Where the Super Warden appears: centred, above the top of the screen. */
const entryPoint = { x: 180, y: -100 };
// Its beam starts at its core, under the hull, and flares out until 120 pixels past its nose.
const wardenCoreBehindNose = superWardenWidth * wardenNoseDepth;
const wardenBeamDelta = beamDelta(
  superWardenWidth * wardenCoreShare,
  superWardenRules.beamWidth,
  wardenCoreBehindNose + 120,
);
/** How far its beam and its aimed volleys' guide lines reach. */
const beamLength = 650;
const volleyGuideLength = 550;
/** A curtain's guides start this far below the hull's centre, clear of its turrets. */
const curtainGuideDrop = 36;
/**
 * The health meter across the top of the screen, just under the arcade display's band, which would cover it;
 * it turns hotter in the last stage, and white-hot while the open nose leaves the Super Warden weak.
 */
export const bossMeter = {
  x: 12,
  y: arcadeDisplay.band.height + 4,
  width: 336,
  height: 7,
  edge: 0xf3c6b8,
  back: 0x452b33,
  fill: 0xd98b73,
  lastStage: 0xff6948,
  weak: 0xfff1c9,
};
/** While the beam charges: a faint band where it will fire, and a ring growing at the cannon's mouth. */
const chargeBand = { fill: 0xff5145, fillAlpha: 0.18, edge: 0xff9b75, edgeAlpha: 0.8 };
const chargeRing = { width: 3, colour: 0xffcf85, radius: 10, growth: 12 };
/** The firing beam's glow layers, outermost first: width share, colour and opacity. */
const beamLayers = [
  [1.3, 0xff2030, 0.15],
  [1, 0xff3040, 0.7],
  [0.78, 0xff5b51, 1],
  [0.52, 0xffb46e, 1],
  [0.26, 0xfff4d6, 1],
] as const;
/** The beam strikes the fighter this far beyond its edge, for the fighter's own width. */
const beamHitMargin = 8;
/** The guide line each aimed shot of a volley shows before it fires. */
const volleyGuide = { colour: 0xff528c, alpha: 0.55 };
/** How far either side of the Super Warden's centre its two extra bursts go off. */
const defeatBurstOffset = 31;
/** The debrief types out this many characters per step, one step every `debriefTypeMs`. */
const debriefTypeChars = 6;
const debriefTypeMs = 20;

/** The Super Warden's hull at each quarter of its hit points lost, and the cue it sounds on reaching it. */
const wardenStages = [
  { texture: superWardenStages[0], cue: null },
  { texture: superWardenStages[1], cue: "wingCrack" },
  { texture: superWardenStages[2], cue: "wingBreach" },
  { texture: superWardenStages[3], cue: "coreRupture" },
] as const;

/** The debrief's text, kept together for later localization. */
const debriefText = {
  title: { cleared: "GLASS MERIDIAN CLEAR", lost: "GAME OVER" } satisfies Record<RunEnd, string>,
  flyAgain: "Fly again",
  startOver: "Start over",
  stage: "MERIDIAN CLEAR",
  kills: "ENEMIES DESTROYED",
  weapons: "WEAPON HITS / FIRED",
  chips: "Power-ups   ",
  hitsTaken: "Hits taken  ",
  terrainHits: "Terrain hits ",
  continues: "Continues   ",
  lifeBonus: "Life bonus  ",
  hitsBy: "HITS BY DISTRICT",
};
/** The Super Warden's stage title, which its hits are counted under. */
export const bossStageTitle = "SUPER WARDEN";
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
  "missile",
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
  hitsByDistrict: Record<string, number>;
  killsByClass: Record<string, number>;
} & Record<(typeof debriefWeapons)[number], WeaponTally>;

/** The scene's services the Super Warden needs beyond those every enemy shares. */
export type BossContext = FlightContext & {
  /** A small hit burst at (`x`, `y`). */
  burst(x: number, y: number): void;
  /** Ends the run. The debrief follows by itself. */
  endRun(kind: RunEnd): void;
  /** Hides every other enemy and drops their locks, ending their retreats, as the Super Warden arrives. */
  clearSky(): void;
};

/** What the debrief needs from the scene. */
export type DebriefContext = {
  readonly score: number;
  readonly stats: FlightTally;
  readonly continuesUsed: number;
  /** Points paid for the lives left, on a clear. */
  readonly lifeBonus: number;
  /** Runs `then` after `ms` milliseconds of scene time. */
  after(ms: number, then: () => void): void;
};

/** The debrief's report: kills by class, then each weapon's hits and shots, then the other tallies. */
/** The hits taken in each district flown through, in route order, under their heading; nothing when there were none. */
export function districtHitLines(hitsByDistrict: Record<string, number>) {
  const lines = [...districtStarts.map((district) => district.name), bossStageTitle]
    .filter((name) => hitsByDistrict[name])
    .map((name) => name.padEnd(14) + hitsByDistrict[name]);
  return lines.length ? ["", debriefText.hitsBy, ...lines] : [];
}

export function debriefReport(stats: FlightTally, continuesUsed = 0, lifeBonus = 0) {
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
    ...(lifeBonus ? [debriefText.lifeBonus + lifeBonus] : []),
    ...(continuesUsed ? [debriefText.continues + continuesUsed] : []),
    ...districtHitLines(stats.hitsByDistrict),
  ].join("\n");
}

/**
 * The Super Warden's sprite, hit points, meter and beam ink, and its hit: each quarter of its hit
 * points lost shows a more damaged hull with its cue, and downing it ends the flight with the debrief.
 */
export class BossHandler implements EnemyHandler<BossContext> {
  /** Set by the scene when it creates the Super Warden's sprite and inks. */
  sprite!: Phaser.GameObjects.Image;
  meter!: Phaser.GameObjects.Graphics;
  beam!: Phaser.GameObjects.Graphics;
  /** The turrets and nose doors, over the hull. */
  parts!: Phaser.GameObjects.Graphics;
  /** Filled when the Super Warden appears. */
  hp = 0;
  /** Its flight and attack state, from src/super-warden.ts. */
  state = newSuperWardenState();
  /** Whether the current beam has already struck the fighter; each beam strikes at most once. */
  private beamHit = false;
  private turrets = superWardenTurrets.map(() => turretRest);
  private sinceFired = Infinity;
  /** Seconds since its last curtain left the pods. */
  private sinceLaunched = Infinity;

  /** Starts a flight with a fresh fight ahead. */
  reset() {
    this.state = newSuperWardenState();
  }

  /**
   * Brings the Super Warden in, clearing the sky, the first frame it is due; then flies it, draws its
   * meter, its beam's charge and firing, and its volleys' guide lines, and fires.
   */
  step(seconds: number, context: BossContext) {
    if (!this.sprite.visible) this.arrive(context);
    this.sprite.setScale(hullScale(this.sprite.width, "superWarden", superWardenWidth));
    const health = superWardenHealth(this.hp);
    const step = stepSuperWarden(this.state, seconds, health, context.ship, {
      muzzleDrop: superWardenWidth * superWardenMuzzleShare,
      coreRise: wardenCoreBehindNose,
    });
    this.sprite.setPosition(step.x, step.y);
    const g = this.meter.clear();
    const beamInk = this.beam.clear();
    g.fillStyle(bossMeter.back, 1).fillRect(bossMeter.x, bossMeter.y, bossMeter.width, bossMeter.height);
    g.fillStyle(
      superWardenOpen(this.state) ? bossMeter.weak : step.stage === 2 ? bossMeter.lastStage : bossMeter.fill,
      1,
    ).fillRect(bossMeter.x, bossMeter.y, bossMeter.width * health, bossMeter.height);
    g.lineStyle(1, bossMeter.edge, 0.9).strokeRect(bossMeter.x, bossMeter.y, bossMeter.width, bossMeter.height);
    if (step.charge) context.cue("charge");
    if (step.beamStarted) this.beamHit = false;
    const wardenBeam = step.beam;
    if (wardenBeam && wardenBeam.width === undefined) {
      const { core } = wardenBeam;
      const dx = Math.cos(wardenBeam.angle),
        dy = Math.sin(wardenBeam.angle);
      const band = beamOutline(core, dx, dy, 0, beamLength, superWardenRules.beamWidth, wardenBeamDelta);
      beamInk.fillStyle(chargeBand.fill, chargeBand.fillAlpha).fillPoints(band, true);
      beamInk
        .lineStyle(1, chargeBand.edge, chargeBand.edgeAlpha)
        .strokePoints(band.slice(0, band.length / 2))
        .strokePoints(band.slice(band.length / 2));
      g.lineStyle(chargeRing.width, chargeRing.colour, 1).strokeCircle(
        step.x + superWardenMouth.x,
        step.y + superWardenMouth.y,
        chargeRing.radius + wardenBeam.age * chargeRing.growth,
      );
    } else if (wardenBeam?.width !== undefined) {
      const { core, width: w } = wardenBeam;
      const dx = Math.cos(wardenBeam.angle),
        dy = Math.sin(wardenBeam.angle);
      for (const [scale, color, alpha] of beamLayers) {
        beamInk
          .fillStyle(color, alpha)
          .fillPoints(beamOutline(core, dx, dy, 0, beamLength, w * scale, wardenBeamDelta), true);
      }
      const px = context.ship.x - core.x,
        py = context.ship.y - core.y;
      const along = px * dx + py * dy;
      if (
        !this.beamHit &&
        along > 0 &&
        Math.abs(px * dy - py * dx) < beamWidthAt(along, w, wardenBeamDelta) / 2 + beamHitMargin
      ) {
        this.beamHit = true;
        context.fighterStruck("beam");
      }
    }
    const barrage = this.state.attack === "barrage";
    const volley = step.volley ?? [];
    const shots = barrage ? [] : turretShots(volley, step.muzzle, this.state.range, step);
    const launches = barrage ? podLaunches(volley, step) : [];
    const guide = (x: number, y: number, dx: number, dy: number) =>
      g
        .lineStyle(1, volleyGuide.colour, volleyGuide.alpha)
        .lineBetween(x, y, x + dx * volleyGuideLength, y + dy * volleyGuideLength);
    for (const { x, y, angle } of shots) {
      const dx = Math.cos(angle),
        dy = Math.sin(angle);
      guide(x, y, dx, dy);
      if (step.fire) context.enemyShot(x, y, superWardenRules.shotSpeed * dx, superWardenRules.shotSpeed * dy);
    }
    // Its curtain is cruise missiles, which can be shot down, like the route's (Edward, 2026-12-28).
    for (const { x, mouth } of launches) {
      guide(x, step.y + curtainGuideDrop, 0, 1);
      if (step.fire) context.cruiseMissile(x, mouth.y, 0, superWardenRules.shotSpeed, { tube: mouth });
    }
    if (step.fire) context.playIncoming();
    this.sinceFired = step.fire && !barrage ? 0 : this.sinceFired + seconds;
    this.sinceLaunched = step.fire && barrage ? 0 : this.sinceLaunched + seconds;
    this.drawParts(step, shots, seconds, context.ship);
  }

  /** Turns each turret to its shot, or to the fighter between attacks, and draws them and the nose doors. */
  private drawParts(
    step: SuperWardenStep,
    shots: readonly TurretShot[],
    seconds: number,
    ship: { x: number; y: number },
  ) {
    this.turrets = this.turrets.map((angle, index) => {
      const mount = superWardenTurrets[index];
      const shot = shots.find(({ turret }) => turret === index);
      const target = shot?.angle ?? Math.atan2(ship.y - step.y - mount.y, ship.x - step.x - mount.x);
      return turnTurret(angle, target, seconds);
    });
    const left = this.state.next - this.state.age;
    const warning = step.volley && !step.fire ? Math.max(0, 1 - left / superWardenRules.warn) : 0;
    drawSuperWardenParts(this.parts.clear(), step, 1, {
      turrets: this.turrets,
      warning: shots.length ? warning : 0,
      sinceFired: this.sinceFired,
      podWarning: shots.length ? 0 : warning,
      sinceLaunched: this.sinceLaunched,
      nose: superWardenNose(this.state),
      firing: step.beam?.width !== undefined,
      time: this.state.age,
      hit: this.sprite.texture.key.endsWith("-flash"),
    });
  }

  private arrive(context: BossContext) {
    context.cue("superGrowl");
    this.sprite.setTexture(superWardenStages[0]).setPosition(entryPoint.x, entryPoint.y).setVisible(true);
    this.hp = superWardenRules.hp;
    this.state = newSuperWardenState();
    this.beamHit = false;
    this.turrets = superWardenTurrets.map(() => turretRest);
    this.sinceFired = Infinity;
    this.sinceLaunched = Infinity;
    context.clearSky();
    this.parts.setVisible(true);
  }

  hitArea() {
    return hullHit("superWarden", superWardenWidth);
  }

  /** Whether its scripted fly-in is over. */
  private droppedIn() {
    return this.state.age >= superWardenEntrySeconds;
  }

  /** Its core, once it has dropped in: a scripted fly-in costs nothing (Edward, 2026-12-26). */
  contactArea() {
    return this.droppedIn() ? coreArea(this.hitArea()) : undefined;
  }

  /** Brackets the whole hull, wider than its hit area. */
  lockBrackets() {
    return { halfWidth: superWardenWidth / 2, halfHeight: this.sprite.displayHeight / 2 };
  }

  owns(actor: Phaser.GameObjects.Image) {
    return actor === this.sprite;
  }

  /** Damage from the fighter's weapons, which counts for more while the nose is open. */
  hit(actor: Phaser.GameObjects.Image, damage: number, context: BossContext) {
    if (!this.owns(actor)) return;
    this.takeDamage(damage * (superWardenOpen(this.state) ? superWardenRules.openDamage : 1), context);
  }

  /** Damage from a super bomb: its set share of the Super Warden, whether or not the nose is open. */
  bombed(damage: number, context: BossContext) {
    this.takeDamage(damage, context);
  }

  private takeDamage(damage: number, context: BossContext) {
    // Nothing hurts it while it drops in, though a hit still shows.
    if (!this.droppedIn()) damage = 0;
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
    this.parts.clear().setVisible(false);
    context.explode(x, y, "carrier", "boss");
    context.burst(x - defeatBurstOffset, y);
    context.burst(x + defeatBurstOffset, y);
    context.endRun("cleared");
  }
}

/** The stage title on the arcade display once the Super Warden falls. */
export const clearedStageTitle = debriefText.stage;

/** Opens the debrief panel and types out its report. A lost run offers to continue first, while `mayContinue`. */
export function showDebrief(context: DebriefContext, kind: RunEnd, mayContinue: boolean) {
  const result = document.getElementById("result")!;
  result.hidden = false;
  result.querySelector("output")!.textContent = String(context.score).padStart(6, "0");
  result.querySelector("strong")!.textContent = debriefText.title[kind];
  const again = result.querySelector<HTMLAnchorElement>("#again")!;
  again.href = flyAgainHref(location.search);
  again.textContent = kind === "lost" ? debriefText.startOver : debriefText.flyAgain;
  const resume = result.querySelector<HTMLElement>("#continue")!;
  const offered = kind === "lost" && mayContinue;
  resume.hidden = !offered;
  // The first choice takes focus, so Enter follows it.
  (offered ? resume : again).focus();
  const report = result.querySelector("pre")!;
  const text = debriefReport(context.stats, context.continuesUsed, context.lifeBonus);
  let shown = 0;
  const type = () => {
    report.textContent = text.slice(0, (shown += debriefTypeChars));
    if (shown < text.length) context.after(debriefTypeMs, type);
    else result.dataset[debriefTyped] = "true";
  };
  type();
}

/** Puts the debrief away for a run that goes on. */
export function hideDebrief() {
  const result = document.getElementById("result")!;
  result.hidden = true;
  delete result.dataset[debriefTyped];
  result.querySelector("pre")!.textContent = "";
}
