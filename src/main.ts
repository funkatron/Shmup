import { retreatY } from "./enemy-flight";
import { carrierEntryX, carrierRules, carrierX } from "./carrier";
import { scoutFanAngles, scoutOnScreen, scoutPosition, scoutProgress, scoutRules } from "./scout";
import { raiderEntrySeconds, raiderPosition, raiderRules, raiderShotAngles } from "./raider";
import {
  frigateFlareSeconds,
  frigateLauncherDrop,
  frigateLauncherOffsets,
  frigatePosition,
  frigateReadyToFire,
  frigateRules,
  frigateSalvoAngles,
} from "./frigate";
import { pickupRadius, inPlayfield, controlsVisible } from "./restoration";
import { phosphorBlast, type BlastClass } from "./phosphor";
import { drawAirframe, drawBastionBase, drawBastionTurret } from "./enemy-art";
import { encounterStart, passSeconds, routeSeconds, routeSection, valleyStart } from "./meridian";
import {
  activeObstacles,
  obstacleY,
  hitsObstacle,
  obstacleFootprint,
  obstacleField,
  obstacleShift,
  buildingPoints,
  scrollSpeed as valleyScrollSpeed,
  ValleyBuildings,
  type Obstacle,
  valleyDescent,
  terrainHitCost,
  type Point,
} from "./valley";
import { isValleyFlyIn, valleyCamera, valleyFlightPose, valleySteeringReturn } from "./valley-camera";
import { drawValleyObstacles } from "./valley-view";
import { drawArrival, drawFighterModel } from "./arrival";
import { City } from "./city";
import { cityStyle, overheadFade } from "./scenery";
import Phaser from "phaser";

import { prepareTraces, beam } from "./beam";
import { hullFit, hullHit, type HullKind } from "./hull-art";

import { CombatAudio, fragments, type Hull } from "./impact";
import {
  bastionGunHp,
  cityRouteTime,
  maxWeaponLevel,
  nextChip,
  segmentBoxEntry,
  simSlices,
  superWardenMaxHp,
  patrolWardenMaxHp,
  patrolWardenCondition,
} from "./rules";
import { formationVoice } from "./voice";
import { cannonPod, cannonRules, cannonVolley } from "./cannon-fire";
import {
  deltaSlots,
  formationHud,
  formationHudAlpha,
  formationHudCentres,
  formationIcons,
  formationNames,
} from "./formation-hud";
import { beamHeading, droneRules, droneVolley } from "./drone-fire";
import { beamDelta, beamOutline, beamWidthAt, reaperCoreShare, wardenCoreShare, wardenNoseDepth } from "./beam-delta";
import {
  fullRoster,
  bastionGunHit,
  hitHalfHeight,
  hitHalfWidth,
  passRoster,
  reaperArrivals,
  reaperAttackX,
  reaperDrift,
  type ReaperLane,
  scoutFlights,
  type EnemyKind,
  type Roster,
  type ScoutSet,
} from "./encounters";
import { straightTrail } from "./missile-trail";
import {
  missileBearing,
  missileExhaustPower,
  missileRules,
  missileSpeed,
  missileStraighten,
  missileTurn,
  missileVolley,
} from "./missile-flight";
import {
  radarForLevel,
  radarHalfAngle,
  radarNose,
  radarRange,
  radarPulse,
  radarPulseSpan,
  radarReaches,
  splitVolley,
} from "./missile-radar";
import { defaultTuning, readTuning, startingLoadout, type Loadout } from "./tuning";
import { mountTuneLink, mountTunePanel, savedTuning } from "./tune-panel";
import { applyWeaponValues } from "./weapon-tuning";
import { applyEnemyValues } from "./enemy-tuning";
import {
  stalkerFanAngles,
  stalkerFirstCooldown,
  stalkerMuzzleDrop,
  stalkerPosition,
  stalkerRules,
  stalkerStartScale,
  stalkerWaveSeconds,
} from "./stalker";
import {
  strikerFireFloor,
  strikerFirstCooldown,
  strikerLane,
  strikerLaunchDelay,
  strikerMuzzleDrop,
  strikerPosition,
  strikerRules,
  strikerWaveSeconds,
} from "./striker";
import {
  droneGuardRadius,
  droneHitRadius,
  fighterHitRadius,
  fighterLimits,
  fighterPickupReach,
  fighterTail,
  trailingSamples,
} from "./fighter-shape";
import { playfieldHeight, playfieldWidth, renderScale } from "./resolution";
import { arrivalSecond, FrameMeter } from "./frame-meter";
import { keyBelongsToPage, keyboardHint, keyboardInput, keyRole } from "./keyboard";

declare const __FLIGHT_BUILD__: { version: string; commit: string; builtAt: string };
const missileSpeedScale = 0.7;
const tuneMode = new URLSearchParams(location.search).has("tune");
const tuning = tuneMode ? readTuning(savedTuning()) : defaultTuning;
if (tuneMode) applyWeaponValues(tuning.weapons);
if (tuneMode) applyEnemyValues(tuning.enemies);
const frameMeter = tuneMode ? new FrameMeter() : undefined;
const { widths: enemyWidths, speeds: enemySpeeds } = tuning;
// The fighter's playtest settings. `?loadout=max` works without ?tune; the tune panel changes
// both during a flight, and each new flight starts from them.
const playtest = {
  loadout: startingLoadout(new URLSearchParams(location.search).get("loadout"), tuning),
  invulnerable: tuning.invulnerable,
  hitAreas: tuning.hitAreas,
};
// Set by the running flight, so a tune panel change reaches the fighter at once.
let applyPlaytest: (() => void) | undefined;
let redrawHitAreas: (() => void) | undefined;
// A faster enemy flies the same path in less time, so its loop ends sooner; a slower one takes longer.
const raiderLifetime = raiderRules.duration / enemySpeeds.raider;
const frigateLifetime = frigateRules.duration / enemySpeeds.frigate;
// Drawn hull widths of the Warden patrol and the Super Warden, in playfield pixels.
const patrolWidth = 120;
const superWardenWidth = 300;
// The Reaper's hit area, unchanged by the hull redesign: an 80-pixel box at the former Warden's
// proportions (58 high for every 104 wide).
// The hit area overlay sits above everything in the playfield. Its colours follow the game: cyan for the
// player's side, green for pickups, red for enemies, gold for their shots, white for terrain.
const hitAreaInk = {
  depth: 20,
  width: 1,
  own: 0x79fff3,
  reach: 0x7dff9a,
  foe: 0xff5a6e,
  shot: 0xffe27a,
  terrain: 0xffffff,
  limit: 0x8fa3ad,
  shotMark: 3,
};
const reaperHit = { halfWidth: 40, halfHeight: (40 * 58) / 104 };
const reaperMaxHp = 50;
// Seconds after arrival before a Reaper's first volley; the second twin waits a little longer.
const reaperFirstCooldown = 1.5;
const reaperTwinStagger = 0.5;

/** One Reaper's flight and attack state. `attack` is 0 drifting, 1 aiming, 2 sweeping, 3 folding. */
type Reaper = {
  sprite: Phaser.GameObjects.Image;
  arrives: number;
  lane: ReaperLane;
  firstCooldown: number;
  spawned: boolean;
  hp: number;
  age: number;
  phase: number;
  cooldown: number;
  attack: number;
  attackAge: number;
  volley: number;
  aim: number;
  bladeHit: boolean;
};
// Beam weapons leave their shooter at the width of the emitter that fires them, then flare out.
const wardenBeamWidth = 70;
// Missile radar look: the cone, and an arc that pulses out from the nose with a fading trail behind it.
const radarColor = 0x9affdf;
const radarTrailArcs = 4;
const radarTrailGap = 6;
// The dashed line from the fighter to each locked enemy.
const lockDash = 3;
const lockGap = 5;
// A falling building jolts the view: [milliseconds, share of the view].
const towerFallShake = [260, 0.008] as const;
const hangarFallShake = [180, 0.005] as const;
// The Super Warden's beam starts at its core, under the hull, and flares out until 120 pixels past its nose.
const wardenCoreBehindNose = superWardenWidth * wardenNoseDepth;
const wardenBeamDelta = beamDelta(superWardenWidth * wardenCoreShare, wardenBeamWidth, wardenCoreBehindNose + 120);
const reaperBladeLayers = [
  [19, 0xff481a, 0.35],
  [10, 0xff8548, 1],
  [3, 0xfff7db, 1],
] as const;
const reaperBladeWidth = reaperBladeLayers[0][0];
const reaperBladeLength = 130;
// How far outside the blade's drawn edge the Reaper's sweep still catches the ship.
const reaperBladeReach = 5.5;
// The blade starts under the hull, so its flare runs past the nose (34 pixels out) to show.
const reaperBladeDelta = beamDelta(reaperHit.halfWidth * 2 * reaperCoreShare, reaperBladeWidth, 70);
// A drone laser starts as thin as its white-hot core and flares to its full glow.
const droneBeamLayers = [
  [12, 0x197bff, 0.18],
  [7, 0x197bff, 0.65],
  [4, 0x5bdcff, 1],
  [1.5, 0xefffff, 1],
] as const;
const droneBeamDelta = beamDelta(4, droneBeamLayers[0][0], 30);

/** Scale for a hull sprite whose texture is `textureWidth` wide, so its hull, not its engine flames, spans `width`. */
function hullScale(textureWidth: number, kind: HullKind, width: number) {
  return width / (textureWidth * hullFit(kind).widthShare);
}
const wardenStages = [
  { texture: "warden", cue: null },
  { texture: "warden-cracked", cue: "wingCrack" },
  { texture: "warden-breached", cue: "wingBreach" },
  { texture: "warden-critical", cue: "coreRupture" },
] as const;
const flightSpeed = 210; // Logical pixels per second.

const lessons = [
  "Steer · left stick or drag",
  "Hold B · continuous cannon fire",
  "Hold Y · homing missiles",
  "Tap X · cycle drone formations",
];
const formations = formationNames;
// How far drones hold from the fighter's centre, so they clear its nose and wings (it doubled in size on
// 2026-12-15; the old distances were 30, 32 and 27).
const droneOrbit = { ahead: 44, roll: 46, spread: 44 };
const shipLimits = fighterLimits(playfieldWidth, playfieldHeight);
// The formation strip: the fighter, drones and drone beams in their game colours. The current one is lit and underlined.
const formationShipColor = 0x62fff4;
const formationDroneColor = 0xe1bfff;
const formationBeamColor = 0x5bdcff;
const formationDimAlpha = 0.3;

type TerrainContact = ReturnType<typeof obstacleField>["firstContact"];
type TerrainObstacle = ReturnType<typeof obstacleField>["firstObstacle"];

// Enemy missile exhaust: the fighter missile's plume colours at about half its 14-pixel length.
const enemyPlumeLength = 8;
const enemyPlumeLayers = [
  [5, 0xff521b, 0.3, 1],
  [3, 0xffa43a, 0.85, 0.8],
  [1.5, 0xfff4bf, 1, 0.48],
] as const;
// From the missile's centre back to its nozzle, in playfield pixels.
const enemyMissileTail = 7;

const newFlightStats = () => ({
  fired: 0,
  hits: 0,
  kills: 0,
  wardens: 0,
  chips: 0,
  hitsTaken: 0,
  terrainHits: 0,
  killsByClass: {} as Record<string, number>,
  cannon: { fired: 0, hits: 0 },
  missiles: { fired: 0, hits: 0 },
  beams: { fired: 0, hits: 0 },
});

class FlightScene extends Phaser.Scene {
  private ship!: Phaser.GameObjects.Image;
  private touchX = 0;
  private touchY = 0;
  private touchButtons = new Map<number, HTMLElement>();
  private score = 0;
  private demo = new URLSearchParams(location.search).get("mode") === "demo";
  private demoTime = 0;
  private pickupGuide?: Phaser.GameObjects.Graphics;
  private pickupCollectedAt?: number;
  private lesson = -1;
  private introTime = 0;
  private arrival?: Phaser.GameObjects.Graphics;
  private pods: Phaser.GameObjects.Image[] = [];
  private missileCooldown = 0;
  private missiles = new Map<
    Phaser.GameObjects.Image,
    {
      age: number;
      target?: Phaser.GameObjects.Image;
      trail: Phaser.GameObjects.Graphics;
      rail: { x: number; y: number };
      heading: number;
      exhaust: Phaser.GameObjects.Graphics;
      points: { x: number; y: number; time: number }[];
    }
  >();
  private lockOverlay!: Phaser.GameObjects.Graphics;
  private formationInk!: Phaser.GameObjects.Graphics;
  private hitInk!: Phaser.GameObjects.Graphics;
  /** The terrain as of the last simulated step, kept so the overlay can be drawn after every position has settled. */
  private hitAreaTerrain?: { obstacles: readonly Obstacle[]; elapsed: number; shift: number };
  // What the formation strip last drew, so it redraws only when that changes.
  private formationDrawn = "";
  // The strip shows for a moment after the formation or the number of drones changes, then hides.
  private formationShowSeconds = 0;
  private missileSide: 1 | -1 = -1;
  private formationDroneCount = 0;
  private lockColors = new Map<Phaser.GameObjects.Image, number>();
  private nextHue = 0.44;
  private cannonLevel = 1;
  private missileLevel = 0;
  private actors: Phaser.GameObjects.Image[] = [];
  private scanDrones = false;
  private pickupInk!: Phaser.GameObjects.Graphics;
  // Every enemy the radar has swept, oldest first. A volley is shared among them.
  private missileLocks: Phaser.GameObjects.Image[] = [];
  private radarSeconds = 0;
  private controlsOverride?: boolean;
  private lastPadConnected?: boolean;
  private droneScanTime = 0;
  private shipHistory: { x: number; y: number }[] = [];
  private historyTime = 0;
  private lockCuePlayed = false;
  private droneLocks = new Map<Phaser.GameObjects.Image, Phaser.GameObjects.Image>();
  private drones: (Phaser.GameObjects.Image & { hp: number; contacts: Set<Phaser.GameObjects.Image> })[] = [];
  private reserves = 0;
  private formation = 0;
  private orbit = 0;
  private formationHeld = false;
  private droneVolleyCooldown = 0;
  private droneBeams: {
    drone: Phaser.GameObjects.Image;
    ink: Phaser.GameObjects.Graphics;
    x: number;
    y: number;
    dx: number;
    dy: number;
    distance: number;
    hits: Set<Phaser.GameObjects.Image>;
    buildings: Set<number>;
  }[] = [];
  private dropIndex = 0;
  private status = document.getElementById("controller")!;

  private marks: Phaser.GameObjects.Image[] = [];
  private farBanks: Phaser.GameObjects.Image[] = [];
  private city?: City;
  private farScroll = 0;
  private reapers: Reaper[] = [];
  private bastions = new Map<
    number,
    { guns: { sprite: Phaser.GameObjects.Image; hp: number; angle: number; cooldown: number; charge: number }[] }
  >();
  private stalkers: { sprite: Phaser.GameObjects.Image; hp: number; cooldown: number; ready: boolean }[] = [];
  private stalkerAge = 0;
  private stalkerWave = 0;
  private strikers: { sprite: Phaser.GameObjects.Image; hp: number; cooldown: number }[] = [];
  private strikerAge = 0;
  private strikerMirror = 1;
  private scouts: {
    set: ScoutSet;
    entry: number;
    fromRight: boolean;
    leader: boolean;
    altitude: number;
    sprite: Phaser.GameObjects.Image;
    down: boolean;
  }[] = [];
  private bridge!: Phaser.GameObjects.Image;
  private shots: Phaser.GameObjects.Image[] = [];
  private target!: Phaser.GameObjects.Image;
  private frigate!: Phaser.GameObjects.Image;
  private carrier!: Phaser.GameObjects.Image;
  private chip!: Phaser.GameObjects.Image;
  private boss!: Phaser.GameObjects.Image;
  private bossMeter!: Phaser.GameObjects.Graphics;
  private bossBeam!: Phaser.GameObjects.Graphics;
  // How far the overhead scenery has faded for the boss fight, from 0 shown to 1 gone.
  private overheadHidden = 0;
  // Hits still flash and count, but cost the fighter nothing (a tune panel switch).
  private invulnerable = false;
  private patrolHp = 0;
  private patrol!: Phaser.GameObjects.Image;
  private patrolAge = 0;
  private patrolPhase = 0;
  private patrolCooldown = 1.5;
  private frigateHp = frigateRules.hp;
  private frigateAge = 0;
  private frigateCooldown = frigateRules.firstSalvo;
  private frigateIgnition = 0;
  private frigateAim = 0;
  private frigateMirror = false;
  private frigateEncounter = false;
  private raiderHp = raiderRules.hp;
  private raiderAge = 0;
  private raiderMirror = false;
  private retreatOrigins = new Map<Phaser.GameObjects.Image, number>();
  private raiderCooldown = raiderRules.firstShot;
  private flashes = new Map<Phaser.GameObjects.Image, number>();
  private bossHp = 0;
  private bossAge = 0;
  private nextFan = 0;
  private bossPhase = 0;
  private bossAttack: "fan" | "barrage" | "beam" = "fan";
  private beamStarted = -1;
  private beamHit = false;
  private aim = 0;
  private warned = false;
  private untilBoss = routeSeconds;
  private startTime = 0;
  private valleyShift = 0;
  private valleyFlyIn = false;
  private diveInk!: Phaser.GameObjects.Graphics;
  private valleyInk!: Phaser.GameObjects.Graphics;
  private struckObstacles = new Set<number>();
  private buildings = new ValleyBuildings();
  private bossPractice = false;
  private simRemainder = 0;
  private cleared = false;
  private salvo = 0;
  private enemyArtInk!: Phaser.GameObjects.Graphics;
  private stageInk!: Phaser.GameObjects.Graphics;
  private carrierTime = 0;
  private carrierHp = carrierRules.hp;
  private chipDrift = 0;
  private stats = newFlightStats();
  private pointer?: { id: number; originX: number; originY: number; x: number; y: number };
  private paused = false;
  private startWasHeld = false;
  private keysHeld = new Set<string>();
  private keyboardUsed = false;
  private mirrored = false;
  private ledges: Phaser.GameObjects.Image[] = [];
  private ledgeScroll = 0;
  private combatAudio = new CombatAudio();
  // `missileAge` marks a missile: seconds since launch, for its exhaust and trail.
  private enemyShots: { sprite: Phaser.GameObjects.Image; vx: number; vy: number; missileAge?: number }[] = [];
  private enemyMissileInk!: Phaser.GameObjects.Graphics;
  private fireCooldown = 0;
  private cannonInk = new Map<Phaser.GameObjects.Image, Phaser.GameObjects.Graphics>();

  create() {
    // The canvas is a whole multiple of the playfield; zoom so game coordinates stay 360 × 480.
    this.cameras.main.setZoom(this.scale.width / playfieldWidth).centerOn(playfieldWidth / 2, playfieldHeight / 2);
    this.bindPointer();
    prepareTraces(this);
    const parallax = new URLSearchParams(location.search).get("parallax") !== "off";
    const style = cityStyle(new URLSearchParams(location.search).get("backgrounds"));
    this.city = parallax ? new City(this, style) : undefined;
    // The filled scenery brings its own ground, depths and overhead pieces, so the traced terrain layers stand
    // down while it is drawn. Without parallax there is no city, so they stay.
    const traced = style === "traced" || !parallax;
    this.farScroll = 0;
    this.farBanks = parallax
      ? Array.from({ length: 4 }, (_, i) =>
          beam(this, 180, i * 192 - 96, "folds")
            .setAlpha(0.4)
            .setDepth(-3)
            .setVisible(traced),
        )
      : [];
    // Every scout set gets its own sprites; each pass's roster decides which set flies.
    const scoutScale = hullScale(this.textures.get("scout").getSourceImage().width, "scout", enemyWidths.scout);
    this.scouts = (Object.keys(scoutFlights) as ScoutSet[]).flatMap((set) =>
      scoutFlights[set].flatMap(({ count, fromRight, start, spacing, altitude }) =>
        Array.from({ length: count }, (_, i) => ({
          set,
          entry: start + spacing * i,
          fromRight,
          altitude,
          leader: i === 0,
          down: false,
          sprite: beam(this, 0, 0, "scout").setFlipX(fromRight).setVisible(false).setScale(scoutScale),
        })),
      ),
    );
    this.marks = Array.from({ length: 5 }, (_, i) =>
      beam(this, 180, i * 128 - 64, "canyon")
        .setAlpha(parallax ? 0.28 : 1)
        .setDepth(-2)
        .setVisible(traced),
    );
    this.bridge = beam(this, 180, this.marks[1].y, "bridge")
      .setAlpha(parallax ? 0.6 : 1)
      .setDepth(0.25);
    this.bridge.setVisible(traced && new URLSearchParams(location.search).get("bridge") !== "off");
    this.shots = [];
    this.enemyShots = [];
    this.mirrored = false;
    this.ledgeScroll = 0;
    this.ledges = parallax
      ? Array.from({ length: 4 }, (_, i) =>
          beam(this, 180, i * 192 - 96, "ledges")
            .setAlpha(0.55)
            .setDepth(-1.5)
            .setVisible(traced),
        )
      : [];
    const detachAudio = this.combatAudio.attach(document.querySelector<HTMLButtonElement>("#sound")!);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, detachAudio);
    this.stats = newFlightStats();
    this.paused = false;
    this.startWasHeld = false;
    this.showStats();
    this.frigate = beam(this, -20, 94, "frigate").setVisible(false);
    this.frigate.setScale(hullScale(this.frigate.width, "frigate", enemyWidths.frigate));
    this.patrol = beam(this, 180, -40, "warden").setVisible(false);
    this.patrol.setScale(hullScale(this.patrol.width, "warden", patrolWidth));
    this.target = beam(this, 180, -75, "raider");
    this.target.setScale(hullScale(this.target.width, "raider", enemyWidths.raider));
    this.raiderHp = raiderRules.hp;
    this.raiderAge = 0;
    this.raiderMirror = false;
    this.retreatOrigins.clear();
    this.raiderCooldown = raiderRules.firstShot;
    this.boss = beam(this, 180, -30, "warden").setVisible(false);
    this.bossMeter = this.add.graphics().setDepth(1);
    // Just below the Warden, so its beam comes out from under the hull.
    this.bossBeam = this.add.graphics().setDepth(-0.05);
    const encounter = new URLSearchParams(location.search).get("encounter");
    this.bossPractice = encounter === "boss";
    this.startTime = encounterStart(encounter);
    this.untilBoss = routeSeconds - this.startTime;
    this.target.setVisible(this.roster().raider);
    this.struckObstacles.clear();
    this.buildings.reset();
    this.valleyShift = 0;
    this.valleyFlyIn = false;
    this.diveInk = this.add.graphics().setDepth(0.35);
    this.valleyInk = this.add.graphics().setDepth(-1.25);
    document.getElementById("stage")!.textContent = this.bossPractice
      ? "SUPER WARDEN"
      : routeSection(this.startTime).sector;
    this.simRemainder = 0;
    this.cleared = false;
    this.salvo = 0;
    this.stageInk = this.add.graphics().setDepth(-0.5);
    this.enemyMissileInk = this.add.graphics().setDepth(-0.5);
    this.enemyArtInk = this.add.graphics().setDepth(0.1);
    this.carrierTime = 0;
    this.carrierHp = carrierRules.hp;
    this.carrier = beam(this, carrierEntryX(enemyWidths.carrier), carrierRules.height, "carrier");
    this.carrier.setScale(hullScale(this.carrier.width, "carrier", enemyWidths.carrier));
    this.carrier.setVisible(this.roster().carrier);
    this.chip = beam(this, 0, 0, "chip-cannon").setVisible(false);
    this.chip.setAlpha(0);
    this.pickupInk = this.add.graphics().setDepth(1);
    this.strikerAge = 0;
    this.strikerMirror = 1;
    this.strikers = Array.from({ length: strikerRules.count }, () => ({
      sprite: beam(this, 180, -100, "raider").setVisible(false),
      hp: 0,
      cooldown: 0,
    }));
    this.reapers = reaperArrivals(tuning.joins).map(({ time, lane }) => ({
      sprite: beam(this, 180, -100, "warden").setVisible(false),
      arrives: time,
      lane,
      // The second twin opens half a second after the first, so their volleys alternate.
      firstCooldown: reaperFirstCooldown + (lane === 1 ? reaperTwinStagger : 0),
      spawned: false,
      hp: reaperMaxHp,
      age: 0,
      phase: 0,
      cooldown: 0,
      attack: 0,
      attackAge: 0,
      volley: 0,
      aim: 0,
      bladeHit: false,
    }));
    this.bastions.clear();
    this.stalkerAge = this.stalkerWave = 0;
    this.stalkers = Array.from({ length: stalkerRules.count }, () => ({
      sprite: beam(this, 180, -100, "raider").setVisible(false),
      hp: 0,
      cooldown: 0,
      ready: false,
    }));
    this.actors = [
      ...this.reapers.map((r) => r.sprite),
      ...this.strikers.map((s) => s.sprite),
      this.boss,
      this.carrier,
      this.frigate,
      this.patrol,
      this.target,
      ...this.scouts.map((s) => s.sprite),
    ];
    this.ship = beam(this, 180, 360, "fighter");
    this.missiles.clear();
    this.cannonInk.clear();
    this.lockColors.clear();
    this.flashes.clear();
    this.patrolHp = 0;
    this.frigateHp = frigateRules.hp;
    this.frigateAge = 0;
    this.frigateCooldown = frigateRules.firstSalvo;
    this.frigateIgnition = 0;
    this.frigateEncounter = false;
    this.lockOverlay = this.add.graphics().setDepth(0.5);
    this.formationInk = this.add.graphics().setDepth(0.45);
    this.hitInk = this.add.graphics().setDepth(hitAreaInk.depth);
    this.formationDrawn = "";
    this.formationShowSeconds = 0;
    this.formationDroneCount = 0;
    this.missileCooldown = 0;
    this.cannonLevel = 1;
    this.missileLevel = 0;
    this.scanDrones = false;
    this.drones = [];
    this.droneLocks.clear();
    this.reserves = 0;
    this.formation = this.orbit = 0;
    this.formationHeld = false;
    this.dropIndex = 0;
    this.droneVolleyCooldown = 0;
    this.missileLocks = [];
    this.radarSeconds = 0;
    this.shipHistory = [];
    this.historyTime = this.droneScanTime = 0;
    this.droneBeams = [];
    this.overheadHidden = 0;
    this.invulnerable = playtest.invulnerable;
    this.hitAreaTerrain = undefined;
    redrawHitAreas = () => this.drawHitAreas();
    applyPlaytest = () => {
      this.invulnerable = playtest.invulnerable;
      // The loadout arrives with the fighter at the end of the descent.
      if (!this.arrival && !this.demo) this.setLoadout(playtest.loadout);
    };
    this.fireCooldown = 0;

    this.pods = [1, -1].map(() => beam(this, 0, 0, "wing-pod"));
    this.positionPods();
    this.score = 0;
    this.addScore(0);
    this.introTime = this.demoTime = 0;
    this.lesson = -1;
    this.ship.setVisible(false);
    this.arrival = this.add.graphics().setDepth(10);
    drawArrival(this.arrival, 0);
    if (this.demo) {
      this.pickupGuide = this.add.graphics().setDepth(2);
      this.pickupCollectedAt = undefined;
      const link = document.querySelector<HTMLAnchorElement>("#mode")!;
      link.textContent = "Play Surrender";
      link.href = location.pathname;
      link.target = "_self";
    }
    const { version, commit, builtAt } = __FLIGHT_BUILD__;
    document.getElementById("build")!.textContent = [
      `v${version}  ·  ${commit}  ·  ${flightSpeed} px/s  ·  render ×${this.scale.width / playfieldWidth}`,
      builtAt,
    ].join("\n");
  }

  update(_time: number, delta: number) {
    if (this.cleared) return;
    const pads = navigator.getGamepads?.() ?? [];
    const pad = Array.from(pads).find((controller) => controller?.connected);
    const connected = Boolean(pad);
    if (this.lastPadConnected !== connected) {
      this.lastPadConnected = connected;
      this.controlsOverride = undefined;
      this.syncControls();
    }
    const startHeld = pad?.buttons[9]?.pressed ?? false;
    if (startHeld && !this.startWasHeld) this.togglePause();
    this.startWasHeld = startHeld;
    const xHeld = !!pad?.buttons[3]?.pressed;
    if (xHeld && !this.formationHeld && !this.paused) this.cycleFormation();
    this.formationHeld = xHeld;
    const elapsedBeforeFrame = routeSeconds - this.untilBoss;
    const message = this.paused
      ? "Paused"
      : !this.arrival && isValleyFlyIn(elapsedBeforeFrame)
        ? elapsedBeforeFrame < valleySteeringReturn
          ? "Lower Valley fly-in"
          : "Brace for rooftops · Steer"
        : pad
          ? "Controller detected"
          : this.keyboardUsed
            ? keyboardHint
            : "Hold to fire · Drag to steer";
    if (message !== this.status.textContent) this.status.textContent = message;
    if (this.paused) return;
    // Paused frames are not flight time, so they stay out of the meter.
    this.measureFrame();

    const stepped = simSlices(delta, this.simRemainder);
    this.simRemainder = stepped.remainderMs;
    const routeTime = cityRouteTime({
      bossPractice: this.bossPractice,
      arriving: Boolean(this.arrival),
      introTime: this.introTime,
      untilBoss: this.untilBoss,
      routeSeconds,
      startTime: this.startTime,
    });
    let simulatedMs = 0;
    for (const slice of stepped.slices) {
      if (this.cleared) break;
      this.advance(slice);
      simulatedMs += slice;
    }
    this.drawHitAreas();
    const elapsed = routeSeconds - this.untilBoss;
    const descent = valleyDescent(elapsed);
    const camera = valleyCamera(elapsed, descent, this.ship.x);
    this.overheadHidden = overheadFade(this.overheadHidden, this.boss.visible, simulatedMs / 1000);
    const overhead = 1 - this.overheadHidden;
    this.city?.draw(simulatedMs / 1000, this.ship.x, routeTime, descent, camera, overhead);
    const flatTerrain = 1 - camera.dive * 0.86;
    this.marks.forEach((mark) => mark.setAlpha((this.city ? 0.28 : 1) * (1 - descent * 0.75) * flatTerrain));
    this.ledges.forEach((ledge) => ledge.setAlpha(0.55 * (1 - descent) * flatTerrain));
    this.bridge.setAlpha((this.city ? 0.6 : 1) * (1 - descent) * flatTerrain * overhead);
    drawValleyObstacles(this.valleyInk, elapsed, this.valleyShift, camera, this.buildings);
    this.diveInk.clear();
    const modelBlend = Math.min(1, camera.dive * 2);
    this.ship.setAlpha(1 - modelBlend);
    if (modelBlend && this.ship.visible) {
      const pose = valleyFlightPose(elapsed);
      drawFighterModel(this.diveInk, {
        ...pose,
        x: this.ship.x + (pose.x - this.ship.x) * camera.dive,
        y: this.ship.y + (pose.y - this.ship.y) * camera.dive,
        opacity: modelBlend,
        time: elapsed,
      });
    }
  }

  private advance(deltaMs: number) {
    // Set again once this step has its terrain; a step that ends early (the fly-in) shows no hit areas.
    this.hitAreaTerrain = undefined;
    const pads = navigator.getGamepads?.() ?? [];
    const pad = Array.from(pads).find((controller) => controller?.connected);
    this.lockCuePlayed = false;
    const seconds = deltaMs / 1000;
    for (const [actor, remaining] of this.flashes) {
      if (remaining > seconds) this.flashes.set(actor, remaining - seconds);
      else {
        actor.setTexture(actor.texture.key.replace(/-flash$/, ""));
        this.flashes.delete(actor);
      }
    }
    this.farScroll = (this.farScroll + 18 * seconds) % 192;
    this.farBanks.forEach((bank, i) => {
      bank.y = i * 192 - 96 + this.farScroll;
    });
    this.ledgeScroll = (this.ledgeScroll + 148 * seconds) % 192;
    this.ledges.forEach((ledge, i) => {
      ledge.y = i * 192 - 96 + this.ledgeScroll;
    });
    for (const mark of this.marks) {
      mark.y += 70 * seconds;
      if (mark.y >= 544) mark.y -= 640;
    }
    this.bridge.y = this.marks[1].y;
    if (this.arrival) {
      this.introTime += seconds;
      const fraction = Math.min(1, this.introTime / 2.6);
      drawArrival(this.arrival, fraction);
      if (fraction === 1) {
        this.arrival.destroy();
        this.arrival = undefined;
        this.ship.setVisible(true);
        if (!this.demo) this.setLoadout(playtest.loadout);
      }
      return;
    }
    const previousElapsed = routeSeconds - this.untilBoss;
    this.untilBoss -= seconds;
    const elapsed = routeSeconds - this.untilBoss;
    const section = routeSection(elapsed);
    const shift = obstacleShift(this.ship.x);
    const previousShift = this.valleyShift;
    const terrain = obstacleField(previousElapsed, elapsed, previousShift, shift, this.buildings);
    this.valleyShift = shift;
    const stageLabel = document.getElementById("stage")!;
    const title = this.untilBoss <= 0 ? "SUPER WARDEN" : section.sector;
    if (stageLabel.textContent !== title) stageLabel.textContent = title;
    this.stageInk.clear();
    if (isValleyFlyIn(elapsed)) {
      if (!this.valleyFlyIn) this.beginValleyFlyIn(previousElapsed < valleyStart);
      this.carrierTime = elapsed % passSeconds;
      if (elapsed >= valleySteeringReturn) this.steerShip(pad, seconds);
      return;
    }
    if (this.valleyFlyIn) {
      this.valleyFlyIn = false;
      this.positionPods();
      // Trailing drones follow the path flown after the handoff, not the pre-cutscene one.
      this.shipHistory = [];
      this.historyTime = 0;
      for (const drone of this.drones) drone.setPosition(this.ship.x, this.ship.y).setVisible(true);
    }
    if (this.demo) this.updateDemo(seconds);
    if (this.untilBoss <= 0) {
      this.updateBoss(seconds);
    } else if (this.untilBoss > 3) {
      const lastWaveTime = this.carrierTime;
      this.carrierTime = elapsed % passSeconds;
      const newWave = routeSection(previousElapsed) !== section || this.carrierTime < lastWaveTime;
      const roster = this.roster();
      if (newWave) {
        this.invalidateTarget(this.carrier);
        for (const scout of this.scouts) this.invalidateTarget(scout.sprite);
        this.mirrored = !this.mirrored;
        this.carrierHp = carrierRules.hp;
        this.flashes.delete(this.carrier);
        this.carrier.setTexture("carrier").setVisible(roster.carrier);
        for (const scout of this.scouts) scout.down = false;
      }
      this.raiderAge += seconds;
      const newRaider = this.raiderAge >= raiderLifetime;
      if (newRaider) {
        this.invalidateTarget(this.target);
        this.raiderAge -= raiderLifetime;
        this.raiderMirror = this.mirrored;
        this.raiderHp = raiderRules.hp;
        this.raiderCooldown = raiderRules.firstShot;
        this.flashes.delete(this.target);
        this.target.setTexture("raider").setVisible(roster.raider);
      }
      const fieldX = (x: number) => (this.mirrored ? 360 - x : x);
      if (this.frigateEncounter) {
        this.frigateAge += seconds;
        if (this.frigateAge >= frigateLifetime) {
          this.invalidateTarget(this.frigate);
          this.frigateEncounter = false;
          this.frigateIgnition = 0;
          this.frigate.setVisible(false);
        }
      }
      const encounterBeat = lastWaveTime < 4 && this.carrierTime >= 4;
      if (section.patrol && encounterBeat && !this.patrol.visible) {
        this.patrolHp = patrolWardenMaxHp;
        this.patrolAge = this.patrolPhase = 0;
        this.patrolCooldown = 1.5;
        this.flashes.delete(this.patrol);
        this.patrol.setTexture("warden").setPosition(180, -40).setVisible(true);
        this.combatAudio.cue("wardenGrowl");
      }
      const newFrigate = roster.frigate && !section.patrol && !this.frigateEncounter && encounterBeat;
      if (newFrigate) {
        this.invalidateTarget(this.frigate);
        this.frigateHp = frigateRules.hp;
        this.frigateAge = 0;
        this.frigateCooldown = frigateRules.firstSalvo;
        this.frigateIgnition = 0;
        this.frigateMirror = this.mirrored;
        this.frigateEncounter = true;
        this.flashes.delete(this.frigate);
        this.frigate.setTexture("frigate").setVisible(true);
      }
      if (this.frigateEncounter) {
        this.moveEnemy(
          this.frigate,
          frigatePosition(this.frigateAge * enemySpeeds.frigate, this.frigateMirror),
          newFrigate,
          terrain.firstContact,
        );
        if (this.frigate.visible) this.updateFrigateSalvo(seconds);
        else this.frigateIgnition = 0;
      }
      this.moveEnemy(
        this.target,
        raiderPosition(this.raiderAge * enemySpeeds.raider, this.raiderMirror),
        newRaider,
        terrain.firstContact,
      );
      this.moveEnemy(
        this.carrier,
        { x: fieldX(carrierX(this.carrierTime * enemySpeeds.carrier, enemyWidths.carrier)), y: this.carrier.y },
        newWave,
        terrain.firstContact,
      );
      if (section.gate >= 0 && this.untilBoss > 3) {
        for (const [index, beat] of section.curtainBeats.entries()) {
          const gap = (section.gate + index) % 8;
          if (this.carrierTime >= beat - 0.85 && this.carrierTime < beat) {
            this.stageInk.lineStyle(1, 0xff8080, 0.8);
            for (let lane = 0; lane < 9; lane++) {
              if (lane === gap || lane === gap + 1) continue;
              const x = 20 + lane * 40;
              this.stageInk.lineBetween(x - 4, 13, x, 24).lineBetween(x, 24, x + 4, 13);
            }
          }
          if (lastWaveTime < beat && this.carrierTime >= beat) {
            this.combatAudio.projectile("incoming");
            for (let lane = 0; lane < 9; lane++) {
              if (lane === gap || lane === gap + 1) continue;
              this.enemyShots.push({
                sprite: beam(this, 20 + lane * 40, 14, "enemy-missile").setRotation(Math.PI),
                vx: 0,
                vy: 168 * missileSpeedScale,
                missileAge: 0,
              });
            }
          }
        }
      }
      this.scouts.forEach((scout) => {
        const { set, sprite, down, entry, fromRight, altitude, leader } = scout;
        const entering = newWave || !sprite.visible;
        const age = this.carrierTime - entry;
        const progress = scoutProgress(age * enemySpeeds.scout, fromRight);
        sprite.setVisible(set === roster.scouts && !down && age >= 0 && scoutOnScreen(progress));
        if (!sprite.visible) return;
        sprite.setFlipX(fromRight !== this.mirrored);
        const course = { bend: section.bend, arcs: section.scoutArcs, depth: section.depth };
        const { x, y } = scoutPosition(progress, fromRight, course, altitude);
        this.moveEnemy(sprite, { x: fieldX(x), y }, entering, terrain.firstContact);
        if (!sprite.visible) {
          scout.down = true;
          return;
        }
        // One fan per formation. A close pass gives the fighter room to escape.
        if (
          leader &&
          age >= scoutRules.fanDelay &&
          lastWaveTime < entry + scoutRules.fanDelay &&
          Math.hypot(sprite.x - this.ship.x, sprite.y - this.ship.y) >= scoutRules.safe
        ) {
          const aim = Math.atan2(this.ship.y - sprite.y, this.ship.x - sprite.x);
          const angles = scoutFanAngles(aim);
          if (angles.length > 0) this.combatAudio.projectile("incoming");
          for (const angle of angles) {
            this.enemyShots.push({
              sprite: beam(this, sprite.x, sprite.y, "incoming"),
              vx: scoutRules.shotSpeed * Math.cos(angle),
              vy: scoutRules.shotSpeed * Math.sin(angle),
            });
          }
        }
      });
    }
    if (this.untilBoss > 0 && this.untilBoss < 3) {
      for (const actor of new Set([...this.actors, ...this.stalkers.map((s) => s.sprite)])) {
        if (!actor.visible) continue;
        if (!this.retreatOrigins.has(actor)) this.retreatOrigins.set(actor, actor.y);
        actor.y = retreatY(this.retreatOrigins.get(actor)!, this.untilBoss, actor.displayHeight / 2);
        if (actor.y + actor.displayHeight / 2 < 0) {
          actor.setVisible(false);
          this.invalidateTarget(actor);
        }
      }
    }
    this.pickupInk.clear();
    if (this.chip.visible) {
      this.chip.x += this.chipDrift * seconds;
      this.chip.y += 68 * seconds;
      if (Math.hypot(this.chip.x - this.ship.x, this.chip.y - this.ship.y) <= pickupRadius + fighterPickupReach) {
        if (this.pickupGuide) this.pickupCollectedAt = this.demoTime;
        this.stats.chips++;
        this.addScore(50);
        this.combatAudio.cue("pickup");
        if (
          this.cannonLevel === maxWeaponLevel &&
          this.missileLevel === maxWeaponLevel &&
          this.drones.length === maxWeaponLevel
        ) {
          this.reserves++;
        } else
          switch (this.chip.texture.key) {
            case "chip-cannon":
              this.cannonLevel = Math.min(maxWeaponLevel, this.cannonLevel + 1);
              break;
            case "chip-missile":
              this.missileLevel = Math.min(maxWeaponLevel, this.missileLevel + 1);
              break;
            case "chip-double":
              if (this.drones.length < maxWeaponLevel) {
                this.deployDrone();
              }
              break;
          }
        this.positionPods();
        this.burst(this.chip.x, this.chip.y);
        this.chip.setVisible(false);
      } else if (this.chip.y > 490) {
        this.chip.setVisible(false);
      }
    }

    if (this.chip.visible) this.drawPickup();
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const shot = this.shots[i];
      const previousY = shot.y;
      const previousX = shot.x;
      const missile = this.missiles.get(shot);
      if (missile) {
        missile.age += seconds;
        if (missile.age < missileRules.ignitionSeconds) {
          shot.setPosition(this.ship.x + missile.rail.x, this.ship.y + missile.rail.y).setRotation(0);
          this.drawMissileExhaust(shot, missile.exhaust, missileExhaustPower(missile.age));
          continue;
        }
        const flightAge = missile.age - missileRules.ignitionSeconds;
        if (flightAge <= seconds) {
          shot.setPosition(this.ship.x + missile.rail.x, this.ship.y + missile.rail.y).setRotation(missile.heading);
        }
        if (missile.target && !this.isLockable(missile.target)) missile.target = undefined;
        if (missile.target) {
          if (flightAge >= missileRules.homingDelaySeconds)
            shot.rotation = missileTurn(shot.rotation, missileBearing(shot, missile.target), seconds);
        } else {
          shot.rotation = missileStraighten(shot.rotation, flightAge, seconds);
        }
      }
      const speed = missile ? missileSpeed(missile.age - missileRules.ignitionSeconds) : cannonRules.speed;
      const travel = speed * seconds;
      shot.x += Math.sin(shot.rotation) * travel;
      shot.y -= Math.cos(shot.rotation) * travel;
      if (missile) {
        this.drawMissileExhaust(shot, missile.exhaust, missileExhaustPower(missile.age));
        missile.points.push({ x: shot.x, y: shot.y, time: missile.age });
        while (missile.points.length && missile.points[0].time < missile.age - missileRules.trailSeconds)
          missile.points.shift();
        missile.trail.clear();
        for (let j = 1; j < missile.points.length; j++) {
          const a = missile.points[j - 1],
            b = missile.points[j];
          missile.trail.lineStyle(3, 0xff9b46, 0.65 * (1 - (missile.age - a.time) / missileRules.trailSeconds));
          missile.trail.lineBetween(a.x, a.y, b.x, b.y);
        }
      }
      const ink = this.cannonInk.get(shot);
      if (ink) {
        ink.clear();
        for (const [width, color, alpha] of [
          [8, 0x5cff91, 0.13],
          [4, 0x38d978, 1],
          [1.5, 0xe5ffdf, 1],
        ]) {
          ink.lineStyle(width, color, alpha);
          ink.lineBetween(
            shot.x,
            shot.y,
            shot.x - Math.sin(shot.rotation) * cannonRules.boltLength,
            shot.y + Math.cos(shot.rotation) * cannonRules.boltLength,
          );
        }
      }
      const hit = this.firstHit(previousX, previousY, shot.x - previousX, shot.y - previousY);
      const contact = terrain.firstObstacle({ x: previousX, y: previousY }, shot, 2);
      const wall = contact?.fraction;
      const blocked = wall !== undefined && wall <= (hit?.fraction ?? 1);
      if (blocked) {
        this.terrainImpact({ x: previousX, y: previousY }, shot, wall);
        this.damageBuilding(contact!.obstacle, missile ? missileRules.damage : cannonRules.damage, elapsed);
      } else if (hit) {
        this.stats[missile ? "missiles" : "cannon"].hits++;
        this.damageEnemy(hit.actor, missile ? missileRules.damage : cannonRules.damage);
      }
      if (
        blocked ||
        hit ||
        shot.y < -5 ||
        shot.x < -12 ||
        shot.x > 372 ||
        (missile && missile.age > missileRules.lifetimeSeconds)
      ) {
        missile?.trail.destroy();
        missile?.exhaust.destroy();
        ink?.destroy();
        this.cannonInk.delete(shot);
        this.missiles.delete(shot);
        shot.destroy();
        this.shots.splice(i, 1);
      }
    }
    if (this.untilBoss > 3) {
      this.updateStrikers(seconds);
      this.updateStalkers(seconds);
      for (const reaper of this.reapers) this.updateReaper(reaper, seconds);
      this.updatePatrol(seconds);
    }
    this.updateBastions(seconds);
    this.drawExpansionAirframes();
    this.updateMissileLock(seconds);
    this.drawFormationHud(seconds);
    this.updateDrones(seconds);
    this.updateEnemyShots(seconds, terrain.firstContact);
    this.hitAreaTerrain = { obstacles: terrain.obstacles, elapsed, shift };
    this.raiderCooldown -= seconds;
    if (this.untilBoss > 3 && this.target.visible && this.raiderAge >= raiderEntrySeconds && this.raiderCooldown <= 0) {
      this.raiderCooldown += raiderRules.interval;
      const aim = Math.atan2(this.ship.y - this.target.y, this.ship.x - this.target.x);
      this.combatAudio.projectile("incoming");
      for (const angle of raiderShotAngles(aim))
        this.enemyShots.push({
          sprite: beam(this, this.target.x, this.target.y, "incoming"),
          vx: raiderRules.shotSpeed * Math.cos(angle),
          vy: raiderRules.shotSpeed * Math.sin(angle),
        });
    }
    this.missileCooldown = Math.max(0, this.missileCooldown - seconds);
    const cannonHeld = Boolean(
      (this.demo && (this.lesson === 1 || (!!this.pickupGuide && !this.chip.visible))) ||
      this.pointer ||
      this.touchFiring("cannon-trigger") ||
      keyboardInput(this.keysHeld).cannon ||
      pad?.buttons[0]?.pressed,
    );
    if (cannonHeld) {
      if (this.fireCooldown > 0) this.fireCooldown -= seconds;
    } else {
      this.fireCooldown = 0;
    }
    this.updateDroneBeams(seconds, terrain.firstObstacle, elapsed);
    this.droneVolleyCooldown = droneVolley(this.droneVolleyCooldown, seconds, cannonHeld, () => this.fireDroneVolley());
    const previousShip = { x: this.ship.x, y: this.ship.y };
    this.steerShip(pad, seconds);

    for (const obstacle of terrain.obstacles) {
      if (
        this.struckObstacles.has(obstacle.entry) ||
        !hitsObstacle(obstacle, previousShip, this.ship, previousElapsed, elapsed, previousShift, shift)
      )
        continue;
      this.struckObstacles.add(obstacle.entry);
      this.stats.hitsTaken++;
      this.stats.terrainHits++;
      this.addScore(-terrainHitCost(this.score, this.invulnerable));
      this.burst(this.ship.x, this.ship.y);
      this.combatAudio.cue("playerHit");
    }

    const previousShots = this.shots.length;
    if (cannonHeld && this.fireCooldown <= 0.000001) {
      const barrels = cannonVolley(
        this.cannonLevel,
        this.ship,
        this.pods.filter((pod) => pod.visible),
      );
      this.stats.cannon.fired += barrels.length;
      barrels.forEach(({ x, y, angle }) => {
        const shot = beam(this, x, y, "bolt").setRotation(angle).setVisible(false);
        this.shots.push(shot);
        this.cannonInk.set(shot, this.add.graphics().setDepth(-1));
        const flash = this.add.graphics().setDepth(1);
        flash.fillStyle(0x9bffb4, 0.65);
        flash.fillCircle(x, y, 8 * 1.7);
        flash.fillStyle(0xe5ffdf, 1);
        flash.fillCircle(x, y, 3 * 1.7);
        this.tweens.add({ targets: flash, alpha: 0, duration: 65, onComplete: () => flash.destroy() });
      });
      this.combatAudio.projectile("bolt");
      this.fireCooldown += 1 / cannonRules.shotsPerSecond;
    }
    const missileHeld =
      (this.demo && this.lesson === 2) ||
      this.pointer ||
      this.touchFiring("missile-trigger") ||
      keyboardInput(this.keysHeld).missiles ||
      pad?.buttons[2]?.pressed;
    // With fireOnLock, volleys fire by themselves while the radar holds a lock (Edward's trial, 2026-12-15).
    const lockHeld = missileRules.fireOnLock && this.missileLocks.some((lock) => this.isLockable(lock));
    if ((missileHeld || lockHeld) && this.missileLevel && this.missileCooldown <= 0) {
      this.launchMissiles(this.missileLevel);
      this.combatAudio.projectile("missiles");
      this.missileCooldown = missileRules.cooldownSeconds;
    }
    this.stats.fired += this.shots.length - previousShots;
    this.drawLocks();
  }

  private beginValleyFlyIn(crossedBoundary: boolean) {
    this.valleyFlyIn = true;
    if (crossedBoundary) this.mirrored = !this.mirrored;
    for (const actor of this.actors) actor.setVisible(false);
    for (const pod of this.pods) pod.setVisible(false);
    for (const drone of this.drones) drone.setVisible(false);
    // The fly-in skips the normal update, so take the formation strip down with the drones here.
    this.drawFormationHud(0);
    for (const shot of this.shots) shot.destroy();
    for (const shot of this.enemyShots) shot.sprite.destroy();
    this.enemyMissileInk.clear();
    for (const missile of this.missiles.values()) {
      missile.trail.destroy();
      missile.exhaust.destroy();
    }
    for (const ink of this.cannonInk.values()) ink.destroy();
    for (const shot of this.droneBeams) shot.ink.destroy();
    for (const stalker of this.stalkers) stalker.sprite.setVisible(false);
    this.shots = [];
    this.enemyShots = [];
    this.missiles.clear();
    this.cannonInk.clear();
    this.droneBeams = [];
    this.droneVolleyCooldown = 0;
    this.missileLocks = [];
    this.radarSeconds = 0;
    this.enemyArtInk.clear();
    this.droneLocks.clear();
    this.lockColors.clear();
    this.lockOverlay.clear();
    // End any frigate pass so its paused timer cannot block the first valley frigate.
    this.invalidateTarget(this.frigate);
    this.frigateEncounter = false;
    this.frigateIgnition = 0;
    this.chip.setVisible(false);
    this.fireCooldown = this.missileCooldown = 0;
    if (this.demo) {
      this.pickupGuide?.clear();
      document.getElementById("lesson")!.hidden = true;
      this.lesson = -1;
    }
  }

  private steerShip(pad: Gamepad | null | undefined, seconds: number) {
    const held = (index: number) => Number(pad?.buttons[index]?.pressed ?? false);
    let x = held(15) - held(14);
    let y = held(13) - held(12);
    if (!x && !y) {
      const stickX = pad?.axes[0] ?? 0;
      const stickY = pad?.axes[1] ?? 0;
      if (Math.hypot(stickX, stickY) >= 0.3) {
        const eighthTurn = Math.PI / 4;
        const angle = Math.round(Math.atan2(stickY, stickX) / eighthTurn) * eighthTurn;
        x = Math.round(Math.cos(angle));
        y = Math.round(Math.sin(angle));
      }
    }
    const keys = keyboardInput(this.keysHeld);
    if (keys.x || keys.y) {
      x = keys.x;
      y = keys.y;
    }
    if (this.touchX || this.touchY) {
      x = this.touchX;
      y = this.touchY;
    }
    if (this.pointer) {
      x = this.pointer.x;
      y = this.pointer.y;
    }
    if (this.demo) {
      x = (180 + 105 * Math.sin(this.demoTime * 0.9) - this.ship.x) / 70;
      y = (345 + 36 * Math.cos(this.demoTime) - this.ship.y) / 70;
      if (this.pickupGuide) {
        const chasing = this.chip.visible;
        x = ((chasing ? this.chip.x : 180) - this.ship.x) / 24;
        y = ((chasing ? this.chip.y : 350) - this.ship.y) / 24;
      }
    }
    const length = Math.hypot(x, y);
    if (length) {
      const distance = flightSpeed * seconds * Math.min(1, length);
      this.ship.x = Phaser.Math.Clamp(this.ship.x + (distance * x) / length, shipLimits.left, shipLimits.right);
      this.ship.y = Phaser.Math.Clamp(this.ship.y + (distance * y) / length, shipLimits.top, shipLimits.bottom);
    }

    // Keep the wing pods out of the cinematic composition until combat resumes.
    if (length && !this.valleyFlyIn) this.positionPods();
  }

  private addScore(points: number) {
    this.score += points;
    document.getElementById("score")!.textContent =
      (this.demo ? "DEMO " : "SCORE ") + String(this.score).padStart(6, "0");
  }

  private updateDemo(seconds: number) {
    this.demoTime += seconds;
    if (this.pickupGuide) {
      const panel = document.getElementById("lesson")!;
      const collected = this.pickupCollectedAt !== undefined;
      const chasing = this.chip.visible;
      const focus = chasing ? this.chip : this.carrier;
      this.pickupGuide.clear();
      if (!collected && focus.visible) {
        const r = (chasing ? 13 : 23) + 2 * Math.sin(this.demoTime * 6);
        this.pickupGuide.lineStyle(1, 0xa8ff80, 0.85);
        this.pickupGuide.strokeCircle(focus.x, focus.y, r);
      }
      const caption = collected
        ? "Cannon upgraded · two parallel shots"
        : chasing
          ? "Fly through the pulsing chip"
          : "Shoot the green carrier";
      panel.hidden = false;
      panel.dataset.step = collected || !chasing ? "1" : "0";
      const label = panel.querySelector(".caption")!;
      if (label.textContent !== caption) label.textContent = caption;
      if (!collected || this.demoTime - this.pickupCollectedAt! < 2) return;
      this.pickupGuide.destroy();
      this.pickupGuide = undefined;
      this.demoTime = 0;
    }
    const next = Math.floor(this.demoTime / 5) % lessons.length;
    if (next !== this.lesson) {
      this.lesson = next;
      const panel = document.getElementById("lesson")!;
      panel.hidden = false;
      panel.dataset.step = String(next);
      panel.querySelector(".caption")!.textContent = lessons[next];
      if (next === 2) this.missileLevel = 2;
      if (next === 3) {
        while (this.drones.length < 3) this.deployDrone();
        this.cycleFormation();
      }
    }
  }

  /** The strip of formation pictograms at the foot of the playfield; up briefly after a change, then hidden. */
  private drawFormationHud(seconds: number) {
    const flying = this.drones.filter((drone) => drone.visible).length;
    if (flying !== this.formationDroneCount) {
      this.formationDroneCount = flying;
      this.formationShowSeconds = formationHud.showSeconds;
    }
    const ink = this.formationInk;
    const alpha = flying ? formationHudAlpha(this.formationShowSeconds) : 0;
    this.formationShowSeconds = Math.max(0, this.formationShowSeconds - seconds);
    ink.setAlpha(alpha);
    const state = alpha > 0 ? String(this.formation) : "hidden";
    if (state === this.formationDrawn) return;
    this.formationDrawn = state;
    ink.clear();
    if (!alpha) return;
    const half = formationHud.box / 2;
    formationHudCentres().forEach((centre, index) => {
      const icon = formationIcons[formations[index]],
        current = index === this.formation,
        alpha = current ? 1 : formationDimAlpha;
      const at = (point: { x: number; y: number }) => ({ x: centre.x + point.x, y: centre.y + point.y });
      ink.lineStyle(1, formationBeamColor, alpha * 0.7);
      for (const mark of icon.marks) ink.strokePoints(mark.map(at), false);
      ink.fillStyle(formationDroneColor, alpha);
      for (const pip of icon.pips.map(at)) ink.fillCircle(pip.x, pip.y, 1.3);
      const ship = at(icon.ship);
      ink.lineStyle(1.2, formationShipColor, alpha);
      ink.strokeTriangle(ship.x, ship.y - 3, ship.x + 2.5, ship.y + 2, ship.x - 2.5, ship.y + 2);
      if (!current) return;
      ink.lineStyle(1.5, formationDroneColor, 1);
      ink.lineBetween(centre.x - half + 2, centre.y + half + 1, centre.x + half - 2, centre.y + half + 1);
    });
  }

  private cycleFormation() {
    this.formation = (this.formation + 1) % formations.length;
    this.formationShowSeconds = formationHud.showSeconds;
    document.getElementById("formation-name")!.textContent = formations[this.formation];
    this.combatAudio.voice(formationVoice[formations[this.formation]]);
  }

  /** The ?tune "Show hit areas" overlay: every shape the collision code tests, drawn where it tests it. */
  private drawHitAreas() {
    const ink = this.hitInk.clear();
    if (!playtest.hitAreas || !this.hitAreaTerrain) return;
    const { obstacles, elapsed, shift } = this.hitAreaTerrain;
    const { own, reach, foe, shot, terrain, limit, width } = hitAreaInk;
    ink.lineStyle(width, limit, 0.7);
    ink.strokeRect(
      shipLimits.left,
      shipLimits.top,
      shipLimits.right - shipLimits.left,
      shipLimits.bottom - shipLimits.top,
    );
    ink.lineStyle(width, terrain, 1);
    for (const obstacle of obstacles) {
      const box = obstacleFootprint(obstacle, elapsed, shift);
      ink.strokeRect(box.x, box.y, box.width, box.height);
    }
    ink.lineStyle(width, foe, 1);
    // Only `actors` can be hit: a stalker still arriving is visible but not yet among them.
    for (const actor of this.actors) {
      if (!actor.visible) continue;
      const halfWidth = this.halfWidth(actor);
      const halfHeight = this.halfHeight(actor);
      ink.strokeRect(actor.x - halfWidth, actor.y - halfHeight, halfWidth * 2, halfHeight * 2);
    }
    ink.lineStyle(width, shot, 1);
    for (const { sprite } of this.enemyShots) ink.strokeCircle(sprite.x, sprite.y, hitAreaInk.shotMark);
    if (this.valleyFlyIn || !this.ship.visible) return;
    ink.lineStyle(width, own, 1);
    ink.strokeCircle(this.ship.x, this.ship.y, fighterHitRadius);
    const droneRadius = formations[this.formation] === "Defensive" ? droneGuardRadius : droneHitRadius;
    for (const drone of this.drones) if (drone.visible) ink.strokeCircle(drone.x, drone.y, droneRadius);
    if (this.chip.visible) {
      ink.lineStyle(width, reach, 1);
      ink.strokeCircle(this.chip.x, this.chip.y, pickupRadius + fighterPickupReach);
    }
  }

  /** Feeds the ?tune frame meter with the unsmoothed frame time. */
  private measureFrame() {
    if (!frameMeter) return;
    const before = frameMeter.lastSecond;
    frameMeter.record(this.game.loop.rawDelta, this.arrival ? arrivalSecond : routeSeconds - this.untilBoss);
    if (frameMeter.lastSecond && frameMeter.lastSecond !== before) tunePanel?.showFrames(frameMeter.lastSecond);
  }

  /** Which enemies the current pass may show. The demo keeps the full script for its lessons. */
  private roster(): Roster {
    return this.demo ? fullRoster : passRoster(Math.floor((routeSeconds - this.untilBoss) / passSeconds), tuning.joins);
  }

  /** The size class of an ordinary enemy. Bastion guns use the scout's hit area. */
  private enemyKind(actor: Phaser.GameObjects.Image): EnemyKind {
    if (this.strikers.some((s) => s.sprite === actor)) return "striker";
    if (this.stalkers.some((s) => s.sprite === actor)) return "stalker";
    if (actor === this.carrier) return "carrier";
    if (actor === this.frigate) return "frigate";
    return actor === this.target ? "raider" : "scout";
  }

  private halfWidth(actor: Phaser.GameObjects.Image) {
    if (actor === this.boss) return hullHit("warden", superWardenWidth).halfWidth;
    if (actor === this.patrol) return hullHit("warden", patrolWidth).halfWidth;
    if (this.reaperOf(actor)) return reaperHit.halfWidth;
    if (this.isBastionGun(actor)) return bastionGunHit.halfWidth;
    const kind = this.enemyKind(actor);
    return hitHalfWidth(kind, enemyWidths[kind]);
  }

  private halfHeight(actor: Phaser.GameObjects.Image) {
    if (actor === this.boss) return hullHit("warden", superWardenWidth).halfHeight;
    if (actor === this.patrol) return hullHit("warden", patrolWidth).halfHeight;
    if (this.reaperOf(actor)) return reaperHit.halfHeight;
    if (this.isBastionGun(actor)) return bastionGunHit.halfHeight;
    const kind = this.enemyKind(actor);
    return hitHalfHeight(kind, enemyWidths[kind]);
  }

  /** Roof guns are the only enemies counted as scouts that do not fly in a scout flight. */
  private isBastionGun(actor: Phaser.GameObjects.Image) {
    return this.enemyKind(actor) === "scout" && !this.scouts.some((scout) => scout.sprite === actor);
  }

  private terrainImpact(from: Point, to: Point, fraction: number) {
    this.burst(from.x + (to.x - from.x) * fraction, from.y + (to.y - from.y) * fraction);
  }

  private moveEnemy(actor: Phaser.GameObjects.Image, to: Point, entering: boolean, contact: TerrainContact) {
    const from = entering ? to : actor;
    const impact = actor.visible ? contact(from, to, this.halfWidth(actor), 7, entering) : undefined;
    if (impact !== undefined) {
      this.terrainImpact(from, to, impact);
      actor.setVisible(false);
      this.invalidateTarget(actor);
    }
    actor.setPosition(to.x, to.y);
  }

  private firstHit(x: number, y: number, dx: number, dy: number) {
    let nearest: { actor: Phaser.GameObjects.Image; fraction: number } | undefined;
    for (const actor of this.actors) {
      if (!actor.visible) continue;
      const fraction = segmentBoxEntry(actor.x - x, actor.y - y, dx, dy, this.halfWidth(actor), this.halfHeight(actor));
      if (fraction !== undefined && (!nearest || fraction < nearest.fraction)) nearest = { actor, fraction };
    }
    return nearest;
  }

  private damageEnemy(actor: Phaser.GameObjects.Image, damage: number) {
    this.stats.hits++;
    const reaper = this.reaperOf(actor);
    if (reaper) {
      reaper.hp = Math.max(0, reaper.hp - damage);
      if (reaper.hp > 0) this.flashHull(actor, reaper.hp <= 16 ? "warden-cracked" : "warden");
      else {
        actor.setVisible(false);
        this.addScore(750);
        this.invalidateTarget(actor);
        this.explode(actor.x, actor.y, "carrier", "reaper");
      }
      return;
    }
    for (const installation of this.bastions.values()) {
      const gun = installation.guns.find((g) => g.sprite === actor);
      if (!gun) continue;
      gun.hp = Math.max(0, gun.hp - damage);
      if (gun.hp === 0) {
        gun.sprite.setVisible(false);
        this.invalidateTarget(gun.sprite);
        phosphorBlast(this, actor.x, actor.y, "bastion");
        if (installation.guns.every((g) => g.hp === 0)) {
          this.addScore(400);
          this.recordKill("bastion");
        }
      }
      return;
    }
    const stalker = this.stalkers.find((s) => s.sprite === actor);
    if (stalker) {
      if (!stalker.ready) return;
      stalker.hp = Math.max(0, stalker.hp - damage);
      if (stalker.hp > 0) this.flashHull(actor, "raider");
      else {
        actor.setVisible(false);
        this.addScore(250);
        this.invalidateTarget(actor);
        this.explode(actor.x, actor.y, "raider", "stalker");
      }
      return;
    }
    const striker = this.strikers.find((s) => s.sprite === actor);
    if (striker) {
      striker.hp = Math.max(0, striker.hp - damage);
      if (striker.hp > 0) this.flashHull(actor, "raider");
      else {
        actor.setVisible(false);
        this.addScore(100);
        this.invalidateTarget(actor);
        this.explode(actor.x, actor.y, "raider", "striker");
      }
      return;
    }
    const scout = this.scouts.find((s) => s.sprite === actor);
    if (scout) {
      this.addScore(100);
      scout.down = true;
      scout.sprite.setVisible(false);
      this.invalidateTarget(actor);
      this.explode(scout.sprite.x, scout.sprite.y, "scout");
    } else if (actor === this.boss) {
      this.bossHp -= damage;
      if (this.bossHp > 0) {
        const stage = Math.floor(4 * (1 - this.bossHp / superWardenMaxHp));
        const { texture, cue } = wardenStages[stage];
        if (this.boss.texture.key.replace(/-flash$/, "") !== texture) {
          this.boss.setTexture(texture);
          if (cue) this.combatAudio.cue(cue);
          this.combatAudio.cue("superGrowl");
        }
        this.flashHull(this.boss, texture);
      }
      if (this.bossHp <= 0) {
        this.addScore(10000);
        this.stats.wardens++;
        this.boss.setVisible(false);
        this.bossMeter.clear();
        this.bossBeam.clear();
        this.explode(this.boss.x, this.boss.y, "carrier", "boss");
        this.burst(this.boss.x - 31, this.boss.y);
        this.burst(this.boss.x + 31, this.boss.y);
        for (const shot of this.enemyShots) shot.sprite.destroy();
        this.enemyMissileInk.clear();
        this.enemyShots = [];
        this.cleared = true;
        this.enemyArtInk.clear();
        // Let the final phosphor detonation finish before displaying results.
        this.time.delayedCall(5220, () => {
          if (this.demo) location.reload();
          else {
            document.getElementById("stage")!.textContent = "MERIDIAN CLEAR";
            const result = document.getElementById("result")!;
            result.hidden = false;
            result.querySelector("output")!.textContent = String(this.score).padStart(6, "0");
            const report = result.querySelector("pre")!;
            const lines = [
              "ENEMIES DESTROYED",
              ...[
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
              ].map((k) => k.padEnd(12) + (this.stats.killsByClass[k] ?? 0)),
              "",
              "WEAPON HITS / FIRED",
              ...(["cannon", "missiles", "beams"] as const).map((k) => {
                const w = this.stats[k];
                return (
                  k.padEnd(12) +
                  w.hits +
                  "/" +
                  w.fired +
                  (w.fired ? " (" + Math.round((100 * w.hits) / w.fired) + "%)" : "")
                );
              }),
              "",
              "Power-ups   " + this.stats.chips,
              "Hits taken  " + this.stats.hitsTaken,
              "Terrain hits " + this.stats.terrainHits,
            ].join("\n");
            let i = 0;
            const type = () => {
              report.textContent = lines.slice(0, (i += 6));
              if (i < lines.length) this.time.delayedCall(20, type);
            };
            type();
          }
        });
      }
    } else if (actor === this.carrier) {
      this.carrierHp = Math.max(0, this.carrierHp - damage);
      if (this.carrierHp > 0) {
        this.flashHull(actor, "carrier");
        return;
      }
      this.addScore(500);
      this.carrier.setVisible(false);
      this.invalidateTarget(actor);
      this.explode(this.carrier.x, this.carrier.y, "carrier");
      const drop = nextChip(this.dropIndex, {
        cannonLevel: this.cannonLevel,
        missileLevel: this.missileLevel,
        drones: this.drones.length,
      });
      this.dropIndex = drop.nextIndex;
      this.chip.setTexture("chip-" + drop.kind);
      this.chip.setPosition(Phaser.Math.Clamp(this.carrier.x, 8, 352), this.carrier.y).setVisible(true);
      this.chipDrift = this.chip.x < 180 ? 20 : -20;
    } else if (actor === this.patrol) {
      this.patrolHp = Math.max(0, this.patrolHp - damage);
      if (this.patrolHp > 0) {
        this.flashHull(actor, patrolWardenCondition(this.patrolHp).cracked ? "warden-cracked" : "warden");
        return;
      }
      this.stats.wardens++;
      this.addScore(400);
      actor.setVisible(false);
      this.invalidateTarget(actor);
      this.explode(actor.x, actor.y, "raider", "patrol");
    } else if (actor === this.frigate) {
      if (this.frigateEncounter) {
        this.frigateHp = Math.max(0, this.frigateHp - damage);
        if (this.frigateHp > 0) {
          this.flashHull(actor, "frigate");
          return;
        }
        this.frigateIgnition = 0;
      }
      this.addScore(400);
      this.frigate.setVisible(false);
      this.invalidateTarget(actor);
      this.explode(this.frigate.x, this.frigate.y, "raider", "frigate");
    } else if (actor === this.target) {
      this.raiderHp = Math.max(0, this.raiderHp - damage);
      if (this.raiderHp > 0) {
        this.flashHull(actor, "raider");
        return;
      }
      this.addScore(200);
      this.target.setVisible(false);
      this.invalidateTarget(actor);
      this.explode(this.target.x, this.target.y, "raider");
    }
  }

  private flashHull(actor: Phaser.GameObjects.Image, hull: string) {
    const flash = hull + "-flash";
    actor.setTexture(this.textures.exists(flash) ? flash : hull);
    this.flashes.set(actor, 0.085);
  }

  // Free and Defensive drones fire only at a target; the other formations fire on every volley.
  private fireDroneVolley() {
    const auto = formations[this.formation] === "Free" || formations[this.formation] === "Defensive";
    let fired = 0;
    for (const drone of this.drones) {
      if (auto && !this.droneLocks.get(drone)?.visible) continue;
      this.fireBeam(drone);
      fired++;
    }
    if (fired) {
      this.stats.fired += fired;
      this.stats.beams.fired += fired;
      this.combatAudio.projectile("beam");
    }
    return fired;
  }

  private fireBeam(drone: Phaser.GameObjects.Image) {
    const { dx, dy } = beamHeading(drone.rotation);
    this.droneBeams.push({
      drone,
      ink: this.add.graphics().setDepth(0.4),
      x: drone.x,
      y: drone.y,
      dx,
      dy,
      distance: 0,
      hits: new Set(),
      buildings: new Set(),
    });
  }

  private updateDroneBeams(seconds: number, contact: TerrainObstacle, elapsed: number) {
    const length = playfieldHeight * droneRules.lengthShare,
      speed = playfieldHeight * droneRules.speedShare;
    for (let i = this.droneBeams.length - 1; i >= 0; i--) {
      const shot = this.droneBeams[i];
      // Track lateral drone motion, but retain the launch heading and forward travel.
      if (shot.drone.active) {
        const lateral = (shot.drone.x - shot.x) * -shot.dy + (shot.drone.y - shot.y) * shot.dx;
        shot.x -= shot.dy * lateral;
        shot.y += shot.dx * lateral;
      }
      const previous = shot.distance;
      shot.distance += speed * seconds;
      const point = (d: number) => ({ x: shot.x + shot.dx * d, y: shot.y + shot.dy * d });
      const tail = point(Math.max(0, shot.distance - length));
      const head = point(shot.distance);
      const sweptTail = point(Math.max(0, previous - length));
      const blocker = contact(sweptTail, head, 0, 0, true);
      const wall = blocker?.fraction;
      // A beam damages a building once, like an enemy, however long it plays on the wall.
      if (blocker && !shot.buildings.has(blocker.obstacle.entry)) {
        shot.buildings.add(blocker.obstacle.entry);
        this.damageBuilding(blocker.obstacle, droneRules.damage, elapsed);
      }
      const end =
        wall === undefined
          ? head
          : {
              x: sweptTail.x + (head.x - sweptTail.x) * wall,
              y: sweptTail.y + (head.y - sweptTail.y) * wall,
            };
      const dx = end.x - sweptTail.x,
        dy = end.y - sweptTail.y;
      for (const actor of this.actors) {
        if (!actor.visible || shot.hits.has(actor)) continue;
        if (
          segmentBoxEntry(
            actor.x - sweptTail.x,
            actor.y - sweptTail.y,
            dx,
            dy,
            this.halfWidth(actor) + 2,
            this.halfHeight(actor) + 2,
          ) !== undefined
        ) {
          if (shot.hits.size === 0) this.stats.beams.hits++;
          shot.hits.add(actor);
          this.damageEnemy(actor, droneRules.damage);
        }
      }
      for (let j = this.enemyShots.length - 1; j >= 0; j--) {
        const sprite = this.enemyShots[j].sprite;
        if (segmentBoxEntry(sprite.x - sweptTail.x, sprite.y - sweptTail.y, dx, dy, 5, 5) !== undefined) {
          if (shot.hits.size === 0) this.stats.beams.hits++;
          shot.hits.add(sprite);
          this.enemyShots.splice(j, 1);
          sprite.destroy();
          this.stats.hits++;
        }
      }
      shot.ink.clear();
      if (wall !== undefined) {
        this.terrainImpact(sweptTail, head, wall);
      } else {
        const from = Math.max(0, shot.distance - length);
        for (const [width, color, alpha] of droneBeamLayers) {
          shot.ink.fillStyle(color, alpha);
          shot.ink.fillPoints(beamOutline(shot, shot.dx, shot.dy, from, shot.distance, width, droneBeamDelta), true);
        }
      }
      if (
        wall !== undefined ||
        shot.distance > length + 1200 ||
        (tail.x < -20 && head.x < -20) ||
        (tail.x > 380 && head.x > 380) ||
        (tail.y < -20 && head.y < -20) ||
        (tail.y > 500 && head.y > 500)
      ) {
        shot.ink.destroy();
        this.droneBeams.splice(i, 1);
      }
    }
  }

  /** Sets the fighter's weapons for playtesting: cannon and missile levels, and the drones flying. */
  private setLoadout({ cannon, missiles, drones }: Loadout) {
    this.cannonLevel = cannon;
    this.missileLevel = missiles;
    while (this.drones.length < drones) this.deployDrone();
    while (this.drones.length > drones) {
      const drone = this.drones.pop()!;
      this.droneLocks.delete(drone);
      drone.destroy();
    }
    // The valley fly-in hides the pods and drones; its handoff shows them again.
    if (this.valleyFlyIn) for (const drone of this.drones) drone.setVisible(false);
    else this.positionPods();
  }

  private deployDrone() {
    const sprite = beam(this, this.ship.x, this.ship.y - 12, "double");
    this.drones.push(Object.assign(sprite, { hp: 3, contacts: new Set<Phaser.GameObjects.Image>() }));
  }

  private damageDrone(index: number) {
    const drone = this.drones[index];
    this.burst(drone.x, drone.y);
    if (--drone.hp > 0) {
      drone.setTint(drone.hp === 2 ? 0xffccaa : 0xff8877);
      return;
    }
    this.drones.splice(index, 1);
    this.droneLocks.delete(drone);
    drone.destroy();
    if (this.reserves > 0) {
      this.reserves--;
      this.deployDrone();
    }
  }

  private updateDrones(seconds: number) {
    this.historyTime += seconds;
    while (this.historyTime >= 0.04) {
      this.historyTime -= 0.04;
      this.shipHistory.unshift({ x: this.ship.x, y: this.ship.y });
      if (this.shipHistory.length > 64) this.shipHistory.pop();
    }
    if (!this.drones.length) return;
    this.orbit += seconds * 2.25;
    const enemies = this.actors.filter((a) => a.visible && a.x >= 0 && a.x <= 360 && a.y >= 0 && a.y <= 480);
    const mode = formations[this.formation],
      count = this.drones.length;
    const available = new Set(
      mode === "Defensive"
        ? this.enemyShots
            .map((shot) => shot.sprite)
            .filter((a) => a.visible && a.x >= 0 && a.x <= 360 && a.y >= 0 && a.y <= 480)
        : enemies,
    );
    const shared = mode !== "Defensive" && enemies.length === 1;
    const auto = mode === "Free" || mode === "Defensive";
    if (!auto) {
      this.droneLocks.clear();
      available.clear();
    }
    this.droneScanTime += seconds;
    this.scanDrones = this.droneScanTime >= 0.25;
    if (this.scanDrones) this.droneScanTime %= 0.25;
    for (const [drone, target] of this.droneLocks) {
      if (!(shared ? available.has(target) : available.delete(target))) this.droneLocks.delete(drone);
    }
    for (const drone of this.drones) {
      if (!this.scanDrones || this.droneLocks.has(drone)) continue;
      let best: Phaser.GameObjects.Image | undefined;
      let range = Infinity;
      for (const target of available) {
        const from = mode === "Defensive" ? this.ship : drone;
        const distance = Math.hypot(target.x - from.x, target.y - from.y);
        if (distance < range) {
          best = target;
          range = distance;
        }
      }
      if (best) {
        this.droneLocks.set(drone, best);
        this.signalLock();
        if (!shared) available.delete(best);
      }
    }
    for (let i = count - 1; i >= 0; i--) {
      const drone = this.drones[i];
      const lane = i - (count - 1) / 2;
      let x = this.ship.x + lane * 18,
        y = this.ship.y - droneOrbit.ahead,
        angle = 0;
      const target = this.droneLocks.get(drone);
      if (mode === "Free" && target) {
        x = target.x + lane * 16;
        y = target.y + 44;
        angle = Math.atan2(target.x - drone.x, drone.y - target.y);
      } else if (mode === "Defensive") {
        const slot = deltaSlots(count)[i];
        x = this.ship.x + slot.x;
        y = this.ship.y + slot.y;
      } else if (mode === "Trailing") {
        const p = this.shipHistory[Math.min(this.shipHistory.length - 1, (i + 1) * trailingSamples)];
        x = p?.x ?? this.ship.x;
        y = p?.y ?? this.ship.y + fighterTail + (i + 1) * 12;
      } else if (mode === "Roll") {
        angle = this.orbit + (i * 2 * Math.PI) / count;
        x = this.ship.x + Math.sin(angle) * droneOrbit.roll;
        y = this.ship.y - Math.cos(angle) * droneOrbit.roll;
      } else if (mode === "Spread") {
        angle = ([-1, 1, -3, 3][i] * Math.PI) / 4;
        x = this.ship.x + droneOrbit.spread * Math.sin(angle);
        y = this.ship.y - droneOrbit.spread * Math.cos(angle);
      }
      const dx = Phaser.Math.Clamp(x, 5, 355) - drone.x,
        dy = Phaser.Math.Clamp(y, 5, 475) - drone.y;
      const step = Math.min(1, (seconds * (mode === "Free" ? 90 : 232.5)) / (Math.hypot(dx, dy) || 1));
      drone.setPosition(drone.x + dx * step, drone.y + dy * step);
      if (target) angle = Math.atan2(target.x - drone.x, drone.y - target.y);
      const turn = Phaser.Math.Angle.Wrap(angle - drone.rotation);
      drone.setRotation(drone.rotation + Phaser.Math.Clamp(turn, -Math.PI * seconds, Math.PI * seconds));
      for (const actor of drone.contacts) {
        if (
          !enemies.includes(actor) ||
          Math.abs(drone.x - actor.x) > this.halfWidth(actor) + 3 ||
          Math.abs(drone.y - actor.y) > 13
        )
          drone.contacts.delete(actor);
      }
      for (const actor of enemies) {
        if (
          drone.contacts.has(actor) ||
          Math.abs(drone.x - actor.x) > this.halfWidth(actor) + 3 ||
          Math.abs(drone.y - actor.y) > 13
        )
          continue;
        drone.contacts.add(actor);
        this.damageDrone(i);
        if (drone.hp === 0) break;
      }
    }
  }

  private drawExpansionAirframes() {
    const ink = this.enemyArtInk,
      time = this.time.now / 1000;
    ink.clear();
    for (const s of this.strikers) {
      s.sprite.setAlpha(0);
      if (s.sprite.visible)
        drawAirframe(
          ink,
          "striker",
          s.sprite.x,
          s.sprite.y,
          enemyWidths.striker,
          s.sprite.rotation,
          1,
          s.hp / strikerRules.hp,
          time,
          this.flashes.has(s.sprite),
        );
    }
    for (const s of this.stalkers) {
      const unfold = Math.max(
        0,
        Math.min(1, (s.sprite.displayWidth / enemyWidths.stalker - stalkerStartScale) / (1 - stalkerStartScale)),
      );
      const alpha = 0.45 + 0.55 * unfold;
      // Preserve the simulation's ascent scale and use it to unfold the airframe.
      const width = s.sprite.displayWidth;
      s.sprite.setAlpha(0);
      if (s.sprite.visible)
        drawAirframe(
          ink,
          "stalker",
          s.sprite.x,
          s.sprite.y,
          width,
          0,
          unfold,
          s.hp / stalkerRules.hp,
          time,
          this.flashes.has(s.sprite),
          alpha,
        );
    }
    for (const reaper of this.reapers) {
      const r = reaper.sprite;
      r.setAlpha(0);
      if (!r.visible) continue;
      const deploy =
        reaper.attack === 1
          ? Math.min(1, reaper.attackAge / 0.75)
          : reaper.attack === 2
            ? 1
            : reaper.attack === 3
              ? Math.max(0, 1 - reaper.attackAge / 1.25)
              : 0;
      const angle =
        reaper.attack === 2
          ? reaper.aim + ((Math.min(1, reaper.attackAge / 0.5) - 0.5) * 75 * Math.PI) / 180
          : reaper.attack === 1
            ? reaper.aim
            : undefined;
      drawAirframe(
        ink,
        "reaper",
        r.x,
        r.y,
        80,
        0,
        deploy,
        reaper.hp / reaperMaxHp,
        time,
        this.flashes.has(r),
        1,
        angle,
      );
    }
  }

  private reaperOf(actor: Phaser.GameObjects.Image) {
    return this.reapers.find((reaper) => reaper.sprite === actor);
  }

  private updateReaper(reaper: Reaper, seconds: number) {
    const elapsed = routeSeconds - this.untilBoss;
    const r = reaper.sprite;
    if (!reaper.spawned && elapsed >= reaper.arrives && this.untilBoss > 3) {
      reaper.spawned = true;
      reaper.hp = reaperMaxHp;
      reaper.age = reaper.phase = reaper.attack = reaper.attackAge = reaper.volley = 0;
      reaper.cooldown = reaper.firstCooldown;
      const { x } = reaperDrift(reaper.lane, 0);
      r.setTexture("warden")
        .setScale(80 / r.width)
        .setPosition(x, -100)
        .setVisible(true);
      // Twins arrive together; one growl announces both.
      if (reaper.lane !== 1) this.combatAudio.cue("wardenGrowl");
    }
    if (!r.visible) return;
    const boost = 1 + (1 - reaper.hp / reaperMaxHp) * 0.5;
    reaper.age += seconds;
    reaper.phase += seconds * 0.9 * boost;
    const entry = 190 * (1 - Math.min(1, reaper.age / 1.5));
    let { x: tx, y: ty } = reaperDrift(reaper.lane, reaper.phase);
    if (reaper.attack === 1 || reaper.attack === 2) {
      tx = reaperAttackX(reaper.lane, this.ship.x);
      ty = Phaser.Math.Clamp(this.ship.y - 130 * 0.78, 40, 340);
    }
    r.x += (tx - r.x) * Math.min(1, seconds * (reaper.attack === 1 ? 3 : 5));
    r.y += (ty - entry - r.y) * Math.min(1, seconds * 4);
    if (reaper.attack === 0) {
      reaper.cooldown -= seconds * boost;
      if (reaper.cooldown <= 0 && reaper.age >= 1.5) {
        const aim = Math.atan2(this.ship.y - r.y, this.ship.x - r.x);
        if (reaper.volley++ % 3 === 2) {
          reaper.attack = 1;
          reaper.attackAge = 0;
          reaper.aim = aim;
          reaper.bladeHit = false;
        } else {
          for (let j = -2; j <= 2; j++) {
            const a = aim + (j * Math.PI) / 16;
            this.enemyShots.push({
              sprite: beam(this, r.x, r.y + 24, "incoming"),
              vx: 220 * Math.cos(a),
              vy: 220 * Math.sin(a),
            });
          }
          this.combatAudio.projectile("incoming");
          reaper.cooldown = 1;
        }
      }
    } else {
      reaper.attackAge += seconds;
      const ink = this.stageInk;
      if (reaper.attack === 1) {
        reaper.aim = Math.atan2(this.ship.y - r.y, this.ship.x - r.x);
        const a = reaper.aim - (75 * Math.PI) / 360,
          b = reaper.aim + (75 * Math.PI) / 360;
        const points = [
          { x: r.x, y: r.y },
          ...Array.from({ length: 17 }, (_, i) => ({
            x: r.x + 130 * Math.cos(a + ((b - a) * i) / 16),
            y: r.y + 130 * Math.sin(a + ((b - a) * i) / 16),
          })),
        ];
        ink.fillStyle(0xff7437, 0.15).fillPoints(points, true);
        ink.lineStyle(1, 0xffa36c, 0.8).strokePoints(points, true);
        if (reaper.attackAge >= 0.75) {
          reaper.attack = 2;
          reaper.attackAge = 0;
        }
      } else if (reaper.attack === 2) {
        const p = Math.min(1, reaper.attackAge / 0.5),
          a = reaper.aim + ((p - 0.5) * 75 * Math.PI) / 180;
        for (const [width, color, alpha] of reaperBladeLayers) {
          const blade = beamOutline(r, Math.cos(a), Math.sin(a), 0, reaperBladeLength, width, reaperBladeDelta);
          ink.fillStyle(color, alpha).fillPoints(blade, true);
        }
        const dx = this.ship.x - r.x,
          dy = this.ship.y - r.y;
        const along = dx * Math.cos(a) + dy * Math.sin(a),
          perp = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a));
        if (
          !reaper.bladeHit &&
          along >= 0 &&
          along <= reaperBladeLength + 8 &&
          perp < beamWidthAt(along, reaperBladeWidth, reaperBladeDelta) / 2 + reaperBladeReach
        ) {
          reaper.bladeHit = true;
          this.stats.hitsTaken++;
          this.burst(this.ship.x, this.ship.y);
          this.combatAudio.cue("playerHit");
        }
        if (p >= 1) {
          reaper.attack = 3;
          reaper.attackAge = 0;
        }
      } else if (reaper.attackAge >= 1.25) {
        reaper.attack = 0;
        reaper.cooldown = 0.5;
      }
    }
    this.stageInk.fillStyle(0x452e34, 1).fillRect(r.x - 40, r.y - 48, 80, 4);
    this.stageInk.fillStyle(0xdba17b, 1).fillRect(r.x - 40, r.y - 48, (80 * reaper.hp) / reaperMaxHp, 4);
  }

  private updateBastions(seconds: number) {
    const elapsed = routeSeconds - this.untilBoss;
    // Mount on the lower edge of alternating side roofs, outside their collision footprint.
    const roofs =
      this.untilBoss > 3
        ? activeObstacles(elapsed).filter((o) => o.x !== 180 && o.kind === "tower" && this.buildings.standing(o))
        : [];
    for (const [entry, b] of this.bastions) {
      if (roofs.some((o) => o.entry === entry)) continue;
      this.actors = this.actors.filter((a) => !b.guns.some((g) => g.sprite === a));
      for (const g of b.guns) {
        this.invalidateTarget(g.sprite);
        g.sprite.destroy();
      }
      this.bastions.delete(entry);
    }
    for (const roof of roofs) {
      let b = this.bastions.get(roof.entry);
      if (!b && !this.roster().bastions) continue;
      if (!b) {
        b = {
          guns: Array.from({ length: 2 }, (_, i) => {
            const sprite = beam(this, 0, -100, "raider").setAlpha(0);
            this.actors.push(sprite);
            return { sprite, hp: bastionGunHp, angle: Math.PI / 2, cooldown: 0.8 + i * 0.35, charge: -1 };
          }),
        };
        this.bastions.set(roof.entry, b);
      }
      const x = roof.x + this.valleyShift,
        y = obstacleY(roof, elapsed) + roof.depth / 2 + 15;
      const ink = this.stageInk;
      const alive = b.guns.some((g) => g.hp > 0);
      drawBastionBase(ink, x, y, alive);
      for (const [i, g] of b.guns.entries()) {
        const gx = x + (i === 0 ? -23.56 : 23.56);
        g.sprite.setPosition(gx, y).setVisible(g.hp > 0);
        if (g.hp <= 0) {
          drawBastionTurret(ink, gx, y, g.angle, 0, -1, 0);
          continue;
        }
        if (y > 15 && y < this.ship.y - 25) {
          const aim = Math.atan2(this.ship.y - y, this.ship.x - gx);
          if (g.charge < 0) {
            const delta = Math.atan2(Math.sin(aim - g.angle), Math.cos(aim - g.angle));
            g.angle += Phaser.Math.Clamp(delta, (-Math.PI / 3) * seconds, (Math.PI / 3) * seconds);
            g.cooldown -= seconds;
            if (g.cooldown <= 0) g.charge = 0.5;
          }
          if (g.charge >= 0) {
            g.charge -= seconds;
            ink
              .lineStyle(1, 0xff9850, 0.45)
              .lineBetween(gx, y, gx + 500 * Math.cos(g.angle), y + 500 * Math.sin(g.angle));
            if (g.charge <= 0) {
              for (let j = -1; j <= 1; j++) {
                const a = g.angle + (j * 25 * Math.PI) / 360;
                this.enemyShots.push({
                  sprite: beam(this, gx + 22 * Math.cos(g.angle), y + 22 * Math.sin(g.angle), "incoming"),
                  vx: 200 * Math.cos(a),
                  vy: 200 * Math.sin(a),
                });
              }
              this.combatAudio.projectile("incoming");
              g.charge = -1;
              g.cooldown = 1.5;
            }
          }
        }
        drawBastionTurret(
          ink,
          gx,
          y,
          g.angle,
          g.hp,
          g.charge,
          Math.max(0, 1 - (1.5 - g.cooldown) / 0.12) * 5 * (g.charge < 0 ? 1 : 0),
        );
      }
      ink.fillStyle(0x382d30, 1).fillRect(x - 38, y - 19, 76, 3);
      ink
        .fillStyle(0xe5a269, 1)
        .fillRect(x - 38, y - 19, (76 * b.guns.reduce((sum, g) => sum + g.hp, 0)) / (bastionGunHp * b.guns.length), 3);
    }
  }

  private updateStalkers(seconds: number) {
    const elapsed = routeSeconds - this.untilBoss;
    if (elapsed < valleyStart || this.untilBoss <= 3) {
      for (const s of this.stalkers) {
        s.sprite.setVisible(false);
        s.ready = false;
      }
      this.actors = this.actors.filter((a) => !this.stalkers.some((s) => s.sprite === a));
      this.stalkerAge = 0;
      return;
    }
    const previous = this.stalkerAge;
    this.stalkerAge += seconds;
    if (previous === 0 || this.stalkerAge >= stalkerWaveSeconds(enemySpeeds.stalker)) {
      this.stalkerAge = seconds;
      this.stalkerWave++;
      this.actors = this.actors.filter((a) => !this.stalkers.some((s) => s.sprite === a));
      // A wave the roster leaves out stays hidden: a stalker with no HP is skipped below.
      const wave = this.roster().stalkers;
      this.stalkers.forEach((s, i) => {
        s.hp = wave ? stalkerRules.hp : 0;
        s.cooldown = stalkerFirstCooldown(i);
        s.ready = false;
        this.invalidateTarget(s.sprite);
        this.flashes.delete(s.sprite);
        s.sprite.setTexture("raider").setVisible(false);
      });
    }
    for (const [i, s] of this.stalkers.entries()) {
      const { x, y, z, exit, side, age } = stalkerPosition(this.stalkerAge, i, this.stalkerWave, enemySpeeds.stalker);
      if (age < 0 || age >= stalkerRules.duration || s.hp <= 0) {
        s.sprite.setVisible(false);
        continue;
      }
      const scale = stalkerStartScale + (1 - stalkerStartScale) * z;
      s.sprite
        .setVisible(true)
        .setPosition(x, y)
        .setScale((enemyWidths.stalker / s.sprite.width) * scale)
        .setAlpha(0.45 + 0.55 * z);
      this.stageInk
        .fillStyle(0x000000, 0.25)
        .fillEllipse(x + side * (1 - z) * 25, y + 25 + z * 30, enemyWidths.stalker * scale, 12 * scale);
      if (age < stalkerRules.approach) continue;
      if (!s.ready) {
        s.ready = true;
        this.actors.push(s.sprite);
      }
      s.cooldown -= seconds;
      if (s.cooldown <= 0 && x > 0 && x < 360 && exit === 0) {
        const aim = Math.atan2(this.ship.y - y, this.ship.x - x);
        for (const a of stalkerFanAngles(aim)) {
          this.enemyShots.push({
            sprite: beam(this, x, y + stalkerMuzzleDrop, "incoming"),
            vx: stalkerRules.shotSpeed * Math.cos(a),
            vy: stalkerRules.shotSpeed * Math.sin(a),
          });
        }
        this.combatAudio.projectile("incoming");
        s.cooldown = stalkerRules.interval;
      }
    }
  }

  private updateStrikers(seconds: number) {
    if (this.untilBoss <= 0) {
      for (const s of this.strikers) s.sprite.setVisible(false);
      return;
    }
    const previous = this.strikerAge;
    this.strikerAge += seconds;
    const launchAgain = strikerLaunchDelay + strikerWaveSeconds(enemySpeeds.striker);
    if ((previous < strikerLaunchDelay && this.strikerAge >= strikerLaunchDelay) || this.strikerAge >= launchAgain) {
      this.strikerAge = strikerLaunchDelay;
      this.strikerMirror *= -1;
      const squadron = this.roster().strikers;
      this.strikers.forEach((s, i) => {
        s.hp = strikerRules.hp;
        s.cooldown = strikerFirstCooldown(i);
        this.invalidateTarget(s.sprite);
        this.flashes.delete(s.sprite);
        s.sprite.setTexture("raider").setPosition(180, -100).setVisible(squadron);
        s.sprite.setScale(enemyWidths.striker / s.sprite.width);
      });
    }
    const age = (this.strikerAge - strikerLaunchDelay) * enemySpeeds.striker;
    if (age < 0) return;
    for (const [i, s] of this.strikers.entries()) {
      if (!s.sprite.visible) continue;
      if (age >= strikerRules.duration) {
        s.sprite.setVisible(false);
        this.invalidateTarget(s.sprite);
        continue;
      }
      const { x, y, entry, exit } = strikerPosition(age, strikerLane(i), this.strikerMirror);
      s.sprite.setRotation(Phaser.Math.Clamp((x - s.sprite.x) * 0.055, -0.55, 0.55)).setPosition(x, y);
      s.cooldown -= seconds;
      if (s.cooldown <= 0 && entry >= 1 && x > 0 && x < 360 && y > 0 && y < strikerFireFloor && exit === 0) {
        const a = Math.atan2(this.ship.y - y, this.ship.x - x);
        this.enemyShots.push({
          sprite: beam(this, x, y + strikerMuzzleDrop, "incoming"),
          vx: strikerRules.shotSpeed * Math.cos(a),
          vy: strikerRules.shotSpeed * Math.sin(a),
        });
        this.combatAudio.projectile("incoming");
        s.cooldown = strikerRules.interval;
      }
    }
  }

  private updatePatrol(seconds: number) {
    if (!this.patrol.visible) return;
    const boost = patrolWardenCondition(this.patrolHp).pace;
    this.patrolAge += seconds;
    this.patrolPhase += seconds * 70 * boost;
    this.patrol.setPosition(
      180 + 108 * Math.sin(this.patrolPhase / 120),
      140 + 55 * Math.sin(this.patrolPhase / 60) - 180 * (1 - Math.min(1, this.patrolAge / 1.5)),
    );
    this.patrolCooldown -= seconds * boost;
    if (this.patrolAge >= 1.5 && this.patrolCooldown <= 0) {
      this.patrolCooldown = 1 / 0.75;
      const x = this.patrol.x,
        y = this.patrol.y + this.patrol.displayHeight * 0.3;
      const aim = Math.atan2(this.ship.y - y, this.ship.x - x);
      this.combatAudio.projectile("incoming");
      for (let i = 0; i < 5; i++) {
        const a = aim + ((i / 4 - 0.5) * 70 * Math.PI) / 180;
        this.enemyShots.push({ sprite: beam(this, x, y, "incoming"), vx: 220 * Math.cos(a), vy: 220 * Math.sin(a) });
      }
    }
    const x = this.patrol.x - 60,
      y = this.patrol.y - this.patrol.displayHeight / 2 - 7;
    this.stageInk.fillStyle(0x452b33, 1);
    this.stageInk.fillRect(x, y, 120, 5);
    this.stageInk.fillStyle(0xd98b73, 1);
    this.stageInk.fillRect(x, y, 120 * patrolWardenCondition(this.patrolHp).health, 5);
  }

  private updateFrigateSalvo(seconds: number) {
    this.frigateCooldown -= seconds;
    if (this.frigateIgnition > 0) {
      this.frigateIgnition -= seconds;
      if (this.frigateIgnition <= 0) {
        this.combatAudio.projectile("incoming");
        const offsets = frigateLauncherOffsets();
        frigateSalvoAngles(this.frigateAim).forEach((heading, i) => {
          const x = this.frigate.x + offsets[i];
          const y = this.frigate.y + frigateLauncherDrop;
          const sprite = beam(this, x, y, "enemy-missile").setRotation(heading + Math.PI / 2);
          const speed = frigateRules.missileSpeed;
          this.enemyShots.push({ sprite, vx: speed * Math.cos(heading), vy: speed * Math.sin(heading), missileAge: 0 });
        });
      }
    }
    if (this.frigateCooldown <= 0 && frigateReadyToFire(this.frigateAge)) {
      this.frigateCooldown += frigateRules.interval;
      this.frigateIgnition = frigateFlareSeconds();
      this.frigateAim = Math.atan2(this.ship.y - this.frigate.y, this.ship.x - this.frigate.x);
    }
    if (this.frigateIgnition > 0) {
      for (const offset of frigateLauncherOffsets()) {
        const x = this.frigate.x + offset;
        const y = this.frigate.y + frigateLauncherDrop;
        this.stageInk.fillStyle(0xffa43a, 0.8);
        this.stageInk.fillTriangle(x - 3, y, x + 3, y, x, y - 12);
        this.stageInk.fillStyle(0xfff4bf, 1);
        this.stageInk.fillCircle(x, y, 2);
      }
    }
  }

  private fireFrigateMissiles() {
    const y = this.frigate.y + 8;
    this.combatAudio.projectile("incoming");
    for (const side of [-1, 1]) {
      const x = this.frigate.x + side * 11;
      const heading = Math.atan2(this.ship.y - y, this.ship.x - x);
      const sprite = beam(this, x, y, "enemy-missile").setRotation(heading + Math.PI / 2);
      this.enemyShots.push({
        sprite,
        vx: 155 * missileSpeedScale * Math.cos(heading),
        vy: 155 * missileSpeedScale * Math.sin(heading),
        missileAge: 0,
      });
    }
  }

  /** A shorter cousin of the fighter missile's plume and trail, drawn for every enemy missile in one layer. */
  private drawEnemyMissileExhaust(sprite: Phaser.GameObjects.Image, vx: number, vy: number, age: number) {
    const ink = this.enemyMissileInk;
    const speed = Math.hypot(vx, vy);
    if (speed === 0) return;
    const backX = -vx / speed,
      backY = -vy / speed;
    const tailX = sprite.x + backX * enemyMissileTail,
      tailY = sprite.y + backY * enemyMissileTail;
    for (const { fromX, fromY, toX, toY, alpha } of straightTrail(tailX, tailY, vx, vy, age)) {
      ink.lineStyle(2.5, 0xff9b46, alpha).lineBetween(fromX, fromY, toX, toY);
    }
    const length = enemyPlumeLength + 2 * Math.sin(this.time.now * 0.09 + sprite.x);
    for (const [width, color, alpha, scale] of enemyPlumeLayers) {
      ink.lineStyle(width, color, alpha);
      ink.lineBetween(tailX, tailY, tailX + backX * length * scale, tailY + backY * length * scale);
    }
  }

  private drawMissileExhaust(shot: Phaser.GameObjects.Image, ink: Phaser.GameObjects.Graphics, power: number) {
    ink.clear();
    const dx = -Math.sin(shot.rotation),
      dy = Math.cos(shot.rotation);
    const x = shot.x + dx * 5,
      y = shot.y + dy * 5;
    const length = (missileRules.plumeLength + 3 * Math.sin(this.time.now * 0.09)) * power;
    for (const [width, color, alpha, scale] of [
      [7, 0xff521b, 0.3, 1],
      [4, 0xffa43a, 0.85, 0.8],
      [2, 0xfff4bf, 1, 0.48],
    ]) {
      ink.lineStyle(width * Math.sqrt(power), color, alpha);
      ink.lineBetween(x, y, x + dx * length * scale, y + dy * length * scale);
    }
  }

  private launchMissiles(level: number) {
    // A lone missile alternates wings from one volley to the next.
    this.missileSide = this.missileSide === 1 ? -1 : 1;
    const volley = missileVolley(level, missileRules, this.missileSide);
    this.stats.missiles.fired += volley.length;
    const targets = splitVolley(
      volley.length,
      this.missileLocks.filter((lock) => this.isLockable(lock)),
    );
    for (const [i, { heading, rail }] of volley.entries()) {
      const target = targets[i];
      const shot = beam(this, this.ship.x + rail.x, this.ship.y + rail.y, "missile");
      this.shots.push(shot);
      this.missiles.set(shot, {
        age: 0,
        target,
        rail,
        heading,
        trail: this.add.graphics().setDepth(-1),
        exhaust: this.add.graphics().setDepth(-0.5),
        points: [],
      });
    }
  }

  private touchFiring(id: string) {
    for (const button of this.touchButtons.values()) if (button.id === id) return true;
    return false;
  }

  private clearTouchControls() {
    for (const button of this.touchButtons.values()) button.classList.remove("active");
    this.touchButtons.clear();
    this.touchX = this.touchY = 0;
  }

  private syncControls() {
    const visible = controlsVisible(Boolean(this.lastPadConnected), this.controlsOverride);
    document.getElementById("deck")!.classList.toggle("controls-hidden", !visible);
    const button = document.getElementById("controls-toggle")!;
    button.textContent = visible ? "Hide controls" : "Show controls";
    button.setAttribute("aria-pressed", String(visible));
    if (!visible) this.clearTouchControls();
  }

  private bindPointer() {
    const canvas = this.game.canvas;
    const pause = document.getElementById("pause")!;
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    this.bindKeyboard(options);
    document.getElementById("controls-toggle")!.addEventListener(
      "click",
      () => {
        this.controlsOverride = !controlsVisible(Boolean(this.lastPadConnected), this.controlsOverride);
        this.syncControls();
      },
      options,
    );
    for (const id of ["steer", "cannon-trigger", "missile-trigger"]) {
      const button = document.getElementById(id)!;
      const steer = (event: PointerEvent) => {
        if (id !== "steer" || !this.touchButtons.has(event.pointerId)) return;
        const rect = button.getBoundingClientRect();
        const dx = event.clientX - rect.left - rect.width / 2;
        const dy = event.clientY - rect.top - rect.height / 2;
        const angle = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI) / 4;
        const moving = Math.hypot(dx, dy) > rect.width * 0.12;
        this.touchX = moving ? Math.round(Math.cos(angle)) : 0;
        this.touchY = moving ? Math.round(Math.sin(angle)) : 0;
      };
      button.addEventListener(
        "pointerdown",
        (event) => {
          if (this.paused || this.demo || event.button !== 0 || this.touchFiring(id)) return;
          button.setPointerCapture(event.pointerId);
          this.touchButtons.set(event.pointerId, button);
          button.classList.add("active");
          steer(event);
        },
        options,
      );
      button.addEventListener("pointermove", steer, options);
      const releaseButton = (event: PointerEvent) => {
        if (!this.touchButtons.delete(event.pointerId)) return;
        button.classList.remove("active");
        if (id === "steer") this.touchX = this.touchY = 0;
      };
      for (const event of ["pointerup", "pointercancel", "lostpointercapture"] as const)
        button.addEventListener(event, releaseButton, options);
    }
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) this.clearTouchControls();
      },
      options,
    );
    const selector = document.getElementById("formation")!;
    document.getElementById("formation-name")!.textContent = formations[0];
    selector.addEventListener(
      "click",
      () => {
        if (!this.paused) this.cycleFormation();
      },
      options,
    );
    const release = (event: PointerEvent) => {
      if (this.pointer?.id === event.pointerId) this.pointer = undefined;
    };
    canvas.addEventListener(
      "pointerdown",
      (event) => {
        if (this.paused || this.pointer || event.button !== 0) return;
        canvas.setPointerCapture(event.pointerId);
        this.pointer = { id: event.pointerId, originX: event.clientX, originY: event.clientY, x: 0, y: 0 };
      },
      options,
    );
    canvas.addEventListener(
      "pointermove",
      (event) => {
        const stick = this.pointer;
        if (!stick || stick.id !== event.pointerId) return;
        const radius = canvas.getBoundingClientRect().width / 10;
        if (radius <= 0) return;
        stick.x = (event.clientX - stick.originX) / radius;
        stick.y = (event.clientY - stick.originY) / radius;
      },
      options,
    );
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      canvas.addEventListener(name, release, options);
    }
    window.addEventListener(
      "blur",
      () => {
        this.pointer = undefined;
        this.clearTouchControls();
      },
      options,
    );
    pause.addEventListener("click", () => this.togglePause(), options);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      listeners.abort();
      this.clearTouchControls();
      this.pointer = undefined;
    });
  }

  private bindKeyboard(options: AddEventListenerOptions) {
    window.addEventListener(
      "keydown",
      (event) => {
        const role = keyRole(event.code);
        if (!role || event.ctrlKey || event.metaKey || event.altKey) return;
        const focused = event.target instanceof HTMLElement ? event.target : undefined;
        const dialogOpen = Boolean(document.querySelector("dialog[open]"));
        if (keyBelongsToPage(focused?.tagName, Boolean(focused?.isContentEditable), event.code, dialogOpen)) return;
        // Arrows and Space would otherwise scroll the page under the playfield.
        event.preventDefault();
        this.keyboardUsed = true;
        if (event.repeat) return;
        if (role === "pause") this.togglePause();
        else if (role === "formation" && !this.paused && !this.cleared) this.cycleFormation();
        else this.keysHeld.add(event.code);
      },
      options,
    );
    window.addEventListener("keyup", (event) => this.keysHeld.delete(event.code), options);
    // A key released while the window is elsewhere never sends keyup, so nothing stays held.
    const release = () => this.keysHeld.clear();
    window.addEventListener("blur", release, options);
    document.addEventListener("visibilitychange", release, options);
  }

  private togglePause() {
    this.clearTouchControls();
    if (this.cleared) return;
    this.paused = !this.paused;
    this.pointer = undefined;
    this.showStats();
    if (this.paused) this.tweens.pauseAll();
    else this.tweens.resumeAll();
  }

  private showStats() {
    const panel = document.getElementById("stats")!;
    document.getElementById("pause")!.textContent = this.paused ? "Resume" : "Pause";
    panel.hidden = !this.paused;
    if (!this.paused) return;
    const { fired, hits, kills, wardens, chips, hitsTaken, terrainHits } = this.stats;
    const accuracy = fired ? Math.round((100 * hits) / fired) + "%" : "—";
    panel.textContent = [
      "FLIGHT STATS",
      "",
      `Score        ${this.score}`,
      `Accuracy     ${accuracy} (${hits}/${fired})`,
      `Destroyed    ${kills}`,
      `Wardens      ${wardens}`,
      `Chips        ${chips}`,
      `Cannon ${this.cannonLevel}/4  Missiles ${this.missileLevel}/4  Drones ${this.drones.length}/4`,
      `Reserve drones  ${this.reserves}`,
      `Hits taken   ${hitsTaken}`,
      `Terrain hits ${terrainHits}`,
    ].join("\n");
  }

  private updateBoss(seconds: number) {
    if (!this.boss.visible) {
      this.combatAudio.cue("superGrowl");
      this.boss.setTexture("warden").setPosition(180, -100).setVisible(true);
      this.bossHp = superWardenMaxHp;
      this.bossAge = this.bossPhase = 0;
      this.nextFan = 2.8;
      this.warned = false;
      this.beamStarted = -1;
      this.beamHit = false;
      this.salvo = 0;
      for (const actor of new Set([...this.actors, ...this.stalkers.map((s) => s.sprite)])) {
        if (actor === this.boss) continue;
        actor.setVisible(false);
        this.invalidateTarget(actor);
      }
      this.retreatOrigins.clear();
    }
    this.boss.setScale(hullScale(this.boss.width, "warden", superWardenWidth));
    this.bossAge += seconds;
    const fraction = Math.max(0, this.bossHp / superWardenMaxHp);
    const boost = 2 - fraction;
    const phase = fraction > 2 / 3 ? 0 : fraction > 1 / 3 ? 1 : 2;
    this.bossPhase += seconds * 40 * boost;
    this.boss.setPosition(180 + 22 * Math.sin(this.bossPhase / 100), 110 - 200 * (1 - Math.min(1, this.bossAge / 1.8)));
    const g = this.bossMeter.clear();
    const beamInk = this.bossBeam.clear();
    g.fillStyle(0x452b33, 1).fillRect(12, 10, 336, 6);
    g.fillStyle(phase === 2 ? 0xff6948 : 0xd98b73, 1).fillRect(12, 10, 336 * fraction, 6);
    const x = this.boss.x,
      y = this.boss.y + this.boss.displayHeight * 0.38;
    if (this.beamStarted >= 0) {
      const age = this.bossAge - this.beamStarted;
      const core = { x, y: y - wardenCoreBehindNose };
      if (age < 2) {
        this.aim = Math.atan2(this.ship.y - core.y, this.ship.x - core.x);
        const dx = Math.cos(this.aim),
          dy = Math.sin(this.aim);
        const band = beamOutline(core, dx, dy, 0, 650, wardenBeamWidth, wardenBeamDelta);
        beamInk.fillStyle(0xff5145, 0.18).fillPoints(band, true);
        beamInk
          .lineStyle(1, 0xff9b75, 0.8)
          .strokePoints(band.slice(0, band.length / 2))
          .strokePoints(band.slice(band.length / 2));
        g.lineStyle(3, 0xffcf85, 1).strokeCircle(core.x, core.y, 10 + age * 12);
      } else if (age < 5) {
        const p = (age - 2) / 3;
        const a = this.aim + ((p - 0.5) * Math.PI) / 6;
        const dx = Math.cos(a),
          dy = Math.sin(a);
        const w = wardenBeamWidth * Math.max(0.08, Math.min(1, p * 25, (1 - p) * 25));
        for (const [scale, color, alpha] of [
          [1.3, 0xff2030, 0.15],
          [1, 0xff3040, 0.7],
          [0.78, 0xff5b51, 1],
          [0.52, 0xffb46e, 1],
          [0.26, 0xfff4d6, 1],
        ]) {
          beamInk
            .fillStyle(color, alpha)
            .fillPoints(beamOutline(core, dx, dy, 0, 650, w * scale, wardenBeamDelta), true);
        }
        const px = this.ship.x - core.x,
          py = this.ship.y - core.y;
        const along = px * dx + py * dy;
        if (
          !this.beamHit &&
          along > 0 &&
          Math.abs(px * dy - py * dx) < beamWidthAt(along, w, wardenBeamDelta) / 2 + 8
        ) {
          this.beamHit = true;
          this.stats.hitsTaken++;
          this.burst(this.ship.x, this.ship.y);
          this.combatAudio.cue("playerHit");
        }
      } else if (age >= 8) {
        this.beamStarted = -1;
        this.nextFan = this.bossAge + 1;
      }
      return;
    }
    if (this.bossAge < this.nextFan - 1) return;
    if (!this.warned) {
      this.bossAttack =
        phase === 0
          ? "fan"
          : phase === 1
            ? this.salvo % 2
              ? "barrage"
              : "fan"
            : (["fan", "barrage", "beam"] as const)[this.salvo % 3];
      this.aim = Math.atan2(this.ship.y - y, this.ship.x - x);
      this.combatAudio.cue("charge");
      this.warned = true;
      if (this.bossAttack === "beam") {
        this.beamStarted = this.bossAge;
        this.beamHit = false;
        this.warned = false;
        this.salvo++;
        return;
      }
    }
    for (let i = 0; i < 10; i++) {
      const k = i / 9 - 0.5;
      const a = this.bossAttack === "barrage" ? Math.PI / 2 : this.aim + (k * 130 * Math.PI) / 180;
      const sx = this.bossAttack === "barrage" ? x + k * 270 : x;
      const dx = Math.cos(a),
        dy = Math.sin(a);
      g.lineStyle(1, 0xff528c, 0.55).lineBetween(sx, y, sx + dx * 550, y + dy * 550);
      if (this.bossAge >= this.nextFan)
        this.enemyShots.push({ sprite: beam(this, sx, y, "incoming"), vx: 250 * dx, vy: 250 * dy });
    }
    if (this.bossAge >= this.nextFan) {
      this.combatAudio.projectile("incoming");
      this.salvo++;
      this.nextFan = this.bossAge + Math.max(1, 1 / (0.75 * boost));
      this.warned = false;
    }
  }

  private drawPickup() {
    const g = this.pickupInk,
      x = this.chip.x,
      y = this.chip.y,
      r = 15 + 3 * Math.sin(this.time.now * 0.009);
    const key = this.chip.texture.key,
      color = key === "chip-missile" ? 0xffae57 : key === "chip-double" ? 0x67d8ff : 0xa5ee78;
    const points = Array.from({ length: 6 }, (_, i) => ({
      x: x + r * Math.sin((i * Math.PI) / 3),
      y: y - r * Math.cos((i * Math.PI) / 3),
    }));
    g.fillStyle(color, 0.15);
    g.fillPoints(points, true);
    g.lineStyle(2, color, 1);
    g.strokePoints(points, true);
    g.lineStyle(1, color, 0.35);
    g.strokeCircle(x, y, r + 4);
    const paths =
      key === "chip-missile"
        ? [
            [
              [-5, 6],
              [-5, -6],
              [0, 1],
              [5, -6],
              [5, 6],
            ],
          ]
        : key === "chip-double"
          ? [
              [
                [-5, 6],
                [-5, -6],
                [2, -6],
                [5, -3],
                [5, 3],
                [2, 6],
                [-5, 6],
              ],
            ]
          : [
              [
                [-5, 6],
                [-5, -6],
                [5, -6],
                [5, 0],
                [-5, 0],
              ],
            ];
    g.lineStyle(2, 0xffffff, 1);
    for (const p of paths)
      g.strokePoints(
        p.map(([a, b]) => ({ x: x + a, y: y + b })),
        false,
      );
  }

  /** The radar works only once the fighter carries missiles. Its pulse locks each enemy it passes over. */
  private updateMissileLock(seconds: number) {
    this.missileLocks = this.missileLocks.filter((lock) => this.isLockable(lock));
    if (!this.missileLevel) {
      this.missileLocks = [];
      this.radarSeconds = 0;
      return;
    }
    const rules = radarForLevel(this.missileLevel);
    const before = this.radarSeconds;
    this.radarSeconds += seconds;
    const spans = radarPulseSpan(before, this.radarSeconds, rules);
    const nose = radarNose(this.ship);
    for (const actor of this.actors) {
      if (this.missileLocks.includes(actor) || !this.isLockable(actor)) continue;
      // The radar treats an enemy as a circle; cover its taller side too, so no part that can be hit is missed.
      const radius = Math.max(this.halfWidth(actor), actor.displayHeight / 2);
      if (!spans.some(({ near, far }) => radarReaches(nose, actor, radius, near, far, rules))) continue;
      // The voice calls the first lock only, so a crowd does not talk over itself.
      if (!this.missileLocks.length) this.combatAudio.voice("lock");
      this.missileLocks.push(actor);
      this.signalLock();
    }
  }

  private isLockable(actor: Phaser.GameObjects.Image) {
    return this.actors.includes(actor) && inPlayfield(actor);
  }

  private invalidateTarget(actor: Phaser.GameObjects.Image) {
    this.missileLocks = this.missileLocks.filter((lock) => lock !== actor);
    for (const missile of this.missiles.values()) if (missile.target === actor) missile.target = undefined;
    for (const [drone, target] of this.droneLocks) if (target === actor) this.droneLocks.delete(drone);
    this.lockColors.delete(actor);
  }

  private signalLock() {
    if (!this.lockCuePlayed) this.combatAudio.cue("lock");
    this.lockCuePlayed = true;
  }

  private frontTarget(x: number, y: number) {
    const locks = new Map<Phaser.GameObjects.Image, number>();
    for (const { target } of this.missiles.values()) {
      if (target) locks.set(target, (locks.get(target) ?? 0) + 1);
    }
    let fewestLocks = Infinity;
    let closest: Phaser.GameObjects.Image | undefined;
    let distance = Infinity;
    const visible = this.actors.filter((a) => a.visible && a.x >= 0 && a.x <= 360 && a.y >= 0 && a.y <= 480);
    for (const actor of visible) {
      if (visible.length > 1 && actor.y >= y) continue;
      const range = Math.hypot(actor.x - x, actor.y - y);
      const count = locks.get(actor) ?? 0;
      if (count < fewestLocks || (count === fewestLocks && range < distance)) {
        fewestLocks = count;
        closest = actor;
        distance = range;
      }
    }
    return closest;
  }

  /** The cone, and the arc that pulses out from the nose and locks what it passes over. */
  private drawRadar() {
    const rules = radarForLevel(this.missileLevel),
      ink = this.lockOverlay,
      nose = radarNose(this.ship),
      range = radarRange(rules),
      half = radarHalfAngle(rules),
      pulse = radarPulse(this.radarSeconds, rules);
    // Phaser measures arcs clockwise from the +x axis; the radar measures from straight up.
    const up = -Math.PI / 2;
    const arc = (radius: number, width: number, alpha: number) => {
      if (radius <= 0) return;
      ink.lineStyle(width, radarColor, alpha);
      ink.beginPath();
      ink.arc(nose.x, nose.y, radius, up - half, up + half);
      ink.strokePath();
    };
    ink.fillStyle(radarColor, 0.05);
    ink.slice(nose.x, nose.y, range, up - half, up + half);
    ink.fillPath();
    ink.lineStyle(1, radarColor, 0.35);
    ink.strokePath();
    // The arc fades as it reaches the rim.
    const strength = 1 - 0.7 * pulse.travelled;
    for (let i = 1; i <= radarTrailArcs; i++)
      arc(pulse.radius - i * radarTrailGap, 4, 0.18 * strength * (1 - i / (radarTrailArcs + 1)));
    arc(pulse.radius, 2, strength);
  }

  private dashedLine(x1: number, y1: number, x2: number, y2: number, color: number) {
    const length = Math.hypot(x2 - x1, y2 - y1);
    if (!length) return;
    const dx = (x2 - x1) / length,
      dy = (y2 - y1) / length;
    this.lockOverlay.lineStyle(1.5, color, 0.8);
    for (let at = 0; at < length; at += lockDash + lockGap) {
      const end = Math.min(length, at + lockDash);
      this.lockOverlay.lineBetween(x1 + dx * at, y1 + dy * at, x1 + dx * end, y1 + dy * end);
    }
  }

  private lockColor(target?: Phaser.GameObjects.Image) {
    if (!target?.visible) return 0xbaffda;
    let color = this.lockColors.get(target);
    if (color === undefined) {
      color = Phaser.Display.Color.HSVToRGB(this.nextHue, 0.65, 1).color;
      this.nextHue = (this.nextHue + 0.381966) % 1;
      this.lockColors.set(target, color);
    }
    return color;
  }

  private drawLocks() {
    this.lockOverlay.clear();
    if (this.missileLevel) this.drawRadar();
    this.lockOverlay.lineStyle(1, 0xdf9eff, 0.95);
    for (const target of this.droneLocks.values()) {
      if (!target.visible || target.active === false) continue;
      const radius = formations[this.formation] === "Defensive" ? 6 : this.halfWidth(target) + 3;
      this.lockOverlay.strokeEllipse(target.x, target.y, radius * 2, Math.min(28, radius * 2));
    }
    const active = new Set<Phaser.GameObjects.Image>();
    const nose = radarNose(this.ship);
    for (const lock of this.missileLocks) {
      if (!this.isLockable(lock)) continue;
      active.add(lock);
      this.dashedLine(nose.x, nose.y, lock.x, lock.y, this.lockColor(lock));
    }
    for (const [shot, { target }] of this.missiles) {
      shot.setTint(this.lockColor(target));
      if (target && this.isLockable(target)) active.add(target);
    }
    for (const [target, color] of this.lockColors) {
      if (!active.has(target)) {
        this.lockColors.delete(target);
        continue;
      }
      const radius = target === this.boss ? 150 : target === this.patrol ? 60 : this.halfWidth(target) + 4;
      this.lockOverlay.lineStyle(1, color, 0.9);
      for (const side of [-1, 1]) {
        for (const end of [-1, 1]) {
          const x = target.x + side * radius,
            y =
              target.y +
              end * (target === this.boss ? this.boss.displayHeight / 2 : Math.max(11, target.displayHeight / 2 + 2));
          this.lockOverlay.lineBetween(x, y, x - side * 4, y);
          this.lockOverlay.lineBetween(x, y, x, y - end * 4);
        }
      }
    }
  }

  private positionPods() {
    this.pods.forEach((pod, index) => {
      const place = cannonPod(this.ship, index === 0 ? 1 : -1);
      pod.setVisible(this.cannonLevel >= index + 2);
      pod.setPosition(place.x, place.y);
    });
  }

  /** Damages a tower or hangar; at 0 HP it collapses, taking its roof guns down with it. */
  private damageBuilding(obstacle: Obstacle, damage: number, time: number) {
    if (!this.buildings.damage(obstacle, damage, time)) return;
    for (const gun of this.bastions.get(obstacle.entry)?.guns ?? []) {
      if (gun.hp > 0) this.damageEnemy(gun.sprite, gun.hp);
    }
    this.addScore(buildingPoints[obstacle.kind] ?? 0);
    this.recordKill("building");
    const x = obstacle.x + this.valleyShift;
    const blast = obstacle.kind === "tower" ? "patrol" : "carrier";
    // The blast rides with the building: down with the valley floor, and sideways as steering shifts it.
    const shiftAtHit = this.valleyShift;
    phosphorBlast(this, x, obstacleY(obstacle, time), blast, (ageMs) => ({
      x: this.valleyShift - shiftAtHit,
      y: (valleyScrollSpeed * ageMs) / 1000,
    }));
    this.combatAudio.explosion("carrier");
    const [duration, intensity] = obstacle.kind === "tower" ? towerFallShake : hangarFallShake;
    this.cameras.main.shake(duration, intensity);
  }

  private recordKill(kind: string) {
    this.stats.kills++;
    this.stats.killsByClass[kind] = (this.stats.killsByClass[kind] ?? 0) + 1;
  }

  private explode(x: number, y: number, hull: Hull, kind: BlastClass = hull) {
    phosphorBlast(this, x, y, kind);
    this.recordKill(kind);
    this.combatAudio.explosion(hull);
    this.burst(x, y);
    const count = fragments(hull);
    for (const side of [-1, 1]) {
      const fringe = beam(this, x, y, side < 0 ? "fringe-red" : "fringe-blue").setDepth(-0.6);
      this.tweens.add({
        targets: fringe,
        x: x + side * count * 0.7,
        scale: 0.34 + count * 0.06,
        alpha: 0,
        duration: 75 + count * 11,
        onComplete: () => fringe.destroy(),
      });
    }
    const offset = Math.random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const angle = offset + (i * 2 * Math.PI) / count;
      const reach = (3 + count * 4) * (0.75 + Math.random() * 0.4);
      const shard = beam(this, x, y, "shard").setRotation(angle).setDepth(-0.5);
      this.tweens.add({
        targets: shard,
        x: x + Math.cos(angle) * reach,
        y: y + Math.sin(angle) * reach,
        rotation: angle + 1.5,
        alpha: 0,
        ease: "Quad.easeOut",
        duration: 130 + count * 35,
        onComplete: () => shard.destroy(),
      });
    }
  }

  private burst(x: number, y: number) {
    const flash = beam(this, x, y, "burst");
    this.tweens.add({
      targets: flash,
      scale: 0.85,
      alpha: 0,
      duration: 220,
      onComplete: () => flash.destroy(),
    });
  }

  private updateEnemyShots(seconds: number, contact: TerrainContact) {
    let playerHit = false;
    this.enemyMissileInk.clear();
    for (let i = this.enemyShots.length - 1; i >= 0; i--) {
      const shot = this.enemyShots[i];
      const { sprite, vx, vy } = shot;
      const from = { x: sprite.x, y: sprite.y };
      sprite.x += vx * seconds;
      sprite.y += vy * seconds;
      if (shot.missileAge !== undefined) {
        shot.missileAge += seconds;
        this.drawEnemyMissileExhaust(sprite, vx, vy, shot.missileAge);
      }
      const wall = contact(from, sprite, 2);
      if (wall !== undefined) {
        this.terrainImpact(from, sprite, wall);
        sprite.destroy();
        this.enemyShots.splice(i, 1);
        continue;
      }
      const radius = formations[this.formation] === "Defensive" ? droneGuardRadius : droneHitRadius;
      const intercept = this.drones.findIndex((d) => Math.hypot(d.x - sprite.x, d.y - sprite.y) <= radius);
      if (intercept >= 0) {
        this.damageDrone(intercept);
        sprite.destroy();
        this.enemyShots.splice(i, 1);
        continue;
      }
      const hit = Math.hypot(sprite.x - this.ship.x, sprite.y - this.ship.y) <= fighterHitRadius;
      if (hit) {
        this.stats.hitsTaken++;
        playerHit = true;
        this.burst(this.ship.x, this.ship.y);
      }
      if (hit || sprite.x < -9 || sprite.x > 369 || sprite.y < -9 || sprite.y > 489) {
        sprite.destroy();
        this.enemyShots.splice(i, 1);
      }
    }
    if (playerHit) this.combatAudio.cue("playerHit");
  }
}

const tunePanel = frameMeter
  ? mountTunePanel(__FLIGHT_BUILD__.commit, frameMeter, {
      loadout: (loadout) => {
        playtest.loadout = { ...loadout };
        applyPlaytest?.();
      },
      invulnerable: (on) => {
        playtest.invulnerable = on;
        applyPlaytest?.();
      },
      hitAreas: (on) => {
        playtest.hitAreas = on;
        // Redrawn here so the switch also takes effect while the flight is paused.
        redrawHitAreas?.();
      },
      weapons: applyWeaponValues,
    })
  : undefined;
if (!tunePanel) mountTuneLink();
const flightBox = document.querySelector("#flight")!.getBoundingClientRect();
// Chosen once at load; rotating the iPad rescales the canvas with CSS like before.
const canvasScale = renderScale({
  cssWidth: flightBox.width,
  cssHeight: flightBox.height,
  devicePixelRatio: window.devicePixelRatio,
  override: new URLSearchParams(location.search).get("res"),
});
new Phaser.Game({
  type: Phaser.AUTO,
  parent: "flight",
  width: playfieldWidth * canvasScale,
  height: playfieldHeight * canvasScale,
  backgroundColor: "#000000",
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: FlightScene,
});
