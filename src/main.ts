import { touchesHull } from "./contact";
import { retreatY } from "./enemy-flight";
import { carrierEntryX, carrierRules } from "./carrier";
import { reaperBladeAngle, reaperBladeDeploy, reaperRules, reaperShown } from "./reaper";
import { drawCloak } from "./reaper-cloak";
import { inPlayfield, controlsVisible } from "./restoration";
import { phosphorBlast, type BlastClass } from "./phosphor";
import type { TerrainContact } from "./flight-context";
import { type EnemyHandler, standardLockBrackets } from "./enemy-handler";
import { BastionHandler, type BastionRoof } from "./handlers/bastion-handler";
import { GroundHandler } from "./handlers/ground-handler";
import {
  BossHandler,
  bossStageTitle,
  clearedStageTitle,
  closeDetails,
  openDetails,
  type BossContext,
} from "./handlers/boss-handler";
import { CarrierHandler } from "./handlers/carrier-handler";
import { cruiseExhaust, CruiseHandler } from "./handlers/cruise-handler";
import { cruiseHull, type CruiseCourse } from "./cruise-missile";
import { CurtainGates } from "./handlers/route-handler";
import { fearPush, holdsFire, noWardenFear, stepWardenFear, type WardenFear } from "./warden-fear";
import { FrigateHandler } from "./handlers/frigate-handler";
import { RaiderHandler } from "./handlers/raider-handler";
import { PatrolHandler, patrolWidth } from "./handlers/patrol-handler";
import { ReaperHandler } from "./handlers/reaper-handler";
import { ScoutHandler, type Scout } from "./handlers/scout-handler";
import { StalkerHandler } from "./handlers/stalker-handler";
import { StrikerHandler } from "./handlers/striker-handler";
import { drawAirframe } from "./enemy-art";
import {
  districtStarts,
  encounterStart,
  passSeconds,
  routeSeconds,
  routeSection,
  valleyStart,
  type DistrictId,
} from "./meridian";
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
  type Point,
} from "./valley";
import { valleyCamera } from "./valley-camera";
import { drawValleyObstacles } from "./valley-view";
import {
  AnyInput,
  attractStart,
  demoLives,
  demoLoadout,
  following,
  stepAttract,
  type AttractFlight,
  type AttractPhase,
  type AttractState,
} from "./attract";
import { flyPilot, newPilot, type PilotState } from "./attract-pilot";
import { drawStrokes } from "./line-art";
import { PauseButton, pausedNotice, pausedTexts, shouldAutoPause } from "./pause";
import { PauseMenu } from "./pause-menu";
import { stepMenu } from "./menu";
import { MenuReader, type MenuInput } from "./menu-reader";
import { menuTap, type ScreenPicture } from "./menu-screen";
import { tallyChoices, tallyLayout, tallyLines, tallyPicture, tallySeconds, type TallyChoice } from "./tally";
import { stageCard, stageCardOpacity, stageCardTexts, type StageCard } from "./stage-card";
import { demoTexts } from "./title-art";
import { arrivalSeconds, drawArrival, drawFighterModel } from "./arrival";
import { City, overheadDepth } from "./city";
import { cityStyle, overheadFade } from "./scenery";
import Phaser from "phaser";

import { prepareTraces, beam } from "./beam";
import { HitFlashes } from "./hit-flash";
import { hullScale, superWardenStages } from "./hull-art";

import { hitSizeOf, type EnemyHitSize } from "./combat-clips";
import { fragments, type Cue, type Hull } from "./impact";
import { combatAudio } from "./game-audio";
import { sceneKeys, startMode } from "./start-mode";
import { TitleScene } from "./title-scene";
import {
  applyPacingValues,
  heavyMayJoin,
  heldRoster,
  pacingRules,
  rosterHeavies,
  wardenMayLaunch,
  type HeavyType,
} from "./pacing";
import { musicMoodOf } from "./music-score";
import { applySoundValues } from "./sound-levels";
import { cityRouteTime, fixedSteps, maxWeaponLevel, segmentBoxEntry, simStepMs } from "./rules";
import { formationVoice } from "./voice";
import { cannonPod, cannonRules, cannonTrigger, cannonVolley, restedCannon } from "./cannon-fire";
import { fallShakes, shakeIntensity } from "./camera-shake";
import { freshPress, padHolds } from "./actions";
import {
  blastBurning,
  blastTouches,
  bombDamage,
  bombFlashMs,
  bombRules,
  bombShake,
  drawBombBlast,
  drawLitDrone,
  dropsBomb,
  fireBomb,
  shelterFighter,
  stepBlast,
  type BombBlast,
} from "./bomb";
import { raiseWeapon, setWeapons } from "./fighter-state";
import { respawnRules, respawnView, stepRespawn, type Respawn } from "./respawn";
import {
  applySurvivalValues,
  canContinue,
  continueRun,
  isSafe,
  safeBlink,
  stepSafety,
  surplusBonus,
  survivalRules,
  takeHit,
  type HitSource,
  type RunEnd,
} from "./survival";
import { flyAgainHref } from "./fly-again";
import { formationNames } from "./formation-hud";
import { FormationStrip } from "./drones/formation-strip";
import { DroneWing, type DroneContext } from "./drones/drone-wing-state";
import { DroneBeams, type BeamContext } from "./drones/drone-beams";
import { drawGuardMarks } from "./drones/guard-marks";
import { droneRules } from "./drone-fire";
import {
  flightShips,
  fullRoster,
  passHeavies,
  passRoster,
  raiderPairStart,
  raiderWingSeconds,
  reaperArrivals,
  scoutFlights,
  type Roster,
  type ScoutFlight,
} from "./encounters";
import { drawSilos, silosInSight } from "./missile-silos";
import { scoutSkin } from "./scout-paths";
import {
  mayReinforce,
  Reinforcements,
  reinforcementFlights,
  reinforcementSets,
  reserveMet,
  reserveTurns,
  thinSkyAt,
  type ReserveType,
} from "./reinforcements";
import { drawEnemyPlume, drawFighterPlume } from "./missile-plume";
import { drawPickupChip } from "./pickup-chip";
import {
  chipDrop,
  type ChipMotion,
  chipEffect,
  chipKindOf,
  chipLeft,
  chipReached,
  chipRules,
  chipTexture,
  maxFallingChips,
  nextChip,
  pickupRadius,
  stepChip,
  throwChip,
  throwSlots,
  wreckChips,
  type ChipKind,
} from "./pickups";
import { flyMissile, missileExhaustPower, missileRules, missileSpeed, missileVolley } from "./missile-flight";
import { drawBolt, drawMissileTrail, drawMuzzleFlash, extendMissileTrail, muzzleFlashMs } from "./fighter-fire-art";
import { radarForLevel, radarNose, radarPulseSpan, radarReaches, splitVolley } from "./missile-radar";
import { drawLockBrackets, drawLockLine, drawRadar } from "./lock-overlay";
import { defaultTuning, readTuning, startingLoadout, type Loadout } from "./tuning";
import { mountTuneLink, mountTunePanel, savedTuning } from "./tune-panel";
import { applyFighterValues, fighterRules } from "./fighter-tuning";
import { applyWeaponValues } from "./weapon-tuning";
import { applyEnemyValues } from "./enemy-tuning";
import { stalkerRules, stalkerStartScale } from "./stalker";
import { strikerRules } from "./striker";
import {
  droneGuardRadius,
  droneHitRadius,
  fighterContactRadius,
  fighterLimits,
  fighterNose,
  fighterPickupReach,
  fighterScale,
  fighterTerrainRadius,
} from "./fighter-shape";
import { playfieldHeight, playfieldWidth, renderScale } from "./resolution";
import { arrivalSecond, FrameMeter } from "./frame-meter";
import { keyBelongsToPage, keyboardHint, keyboardInput } from "./keyboard";
import { bindDeckTap, PlayerInput } from "./player-input";
import { catchingDrone, droneCatchRadius, flyShot, shotHitsFighter, shotOffscreen, type EnemyShot } from "./enemy-shot";
import { mountFullScreen } from "./full-screen";
import { bindThreeFingerTap } from "./three-finger-tap";
import { doorsOpen, drawHangar, hangarAge, hangarBay, hangarTimes, wardenWaits } from "./patrol-hangar";
import { lightTint, patrolLight, patrolRise } from "./patrol-warden";
import { arcadeDisplay, displayKey, displayNotices, drawDisplay, type DisplayState } from "./arcade-display";
import { addShotEnd, drawShotEnd, stepShotEnds, type ShotEnd } from "./shot-end";
import { enterScore, nameScore, rankOf, readScores, saveScores } from "./high-score";
import { InitialsScreens, startEntry } from "./initials";
import { applyOptions, readOptions } from "./options";
import { browserStorage, readSaved, saveKeys, writeSaved } from "./save";
import { addPoints, newRun, winLives, type RunState } from "./run-state";
import { fighterSpeed, gearLevel, gearNotice, middleGear, nextGear } from "./speed-control";
import { flightSpeed, moveShip, padDirection, steerDirection, type Direction } from "./steering";

declare const __FLIGHT_BUILD__: { version: string; commit: string; builtAt: string };
/** The screen this address opens: the title, a flight or the demo. */
const opened = startMode(location.search);
const tuneMode = new URLSearchParams(location.search).has("tune");
const tuning = tuneMode ? readTuning(savedTuning()) : defaultTuning;
applyOptions(readOptions(readSaved(browserStorage(), saveKeys.options)));
// After the options, so that in tune mode the panel's values win.
if (tuneMode) applyFighterValues(tuning.fighter);
if (tuneMode) applySurvivalValues(tuning.survival);
if (tuneMode) applySoundValues(tuning.sound);
if (tuneMode) applyPacingValues(tuning.pacing);
if (tuneMode) applyWeaponValues(tuning.weapons);
if (tuneMode) applyEnemyValues(tuning.enemies);
/**
 * The camera shake when a life is lost: its length, and its reach as a share of the playfield's width.
 * About 12 px, with a white flash and a notice: 6 px alone was too subtle (Edward, 2026-12-27).
 */
const lifeLostShake = { ms: 360, reach: 0.034 };
const lifeLostFlashMs = 160;
/** Past ignition by this much, a missile no longer rides its rail. */
const railClearSeconds = 0.001;
/** The last pass before the Super Warden starts here, in route seconds. */
const lastPassStart = routeSeconds - passSeconds;
/**
 * The two carriers before the Super Warden: seconds into the last pass they set out (5 s before it
 * arrives), how long they are given to cross, and how far the second flies from the first's line.
 * It flies lower, clear of where the Super Warden comes to rest.
 */
const lastCarriers = { delay: 5, seconds: 12, lift: -60 };
/** The shield's flash, in the phosphor's teal, and the ring it leaves round the fighter while it is safe. */
const shieldFlash = { ms: 180, red: 104, green: 231, blue: 227 };
const shieldRing = { radius: 30, color: 0x68e7e3, width: 3 };
const hitNoticeSeconds = 1.5;
const extendNoticeSeconds = 1.5;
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
// The Reaper's hit area, unchanged by the hull redesign: an 80-pixel box at the former Warden's
// proportions (58 high for every 104 wide).
// The hit area overlay sits above everything in the playfield. Its colours follow the game: cyan for the
// player's side, green for pickups, red for enemies, orange for the cores
// the fighter can fly into, gold for their shots, white for terrain.
const hitAreaInk = {
  depth: 20,
  width: 1,
  own: 0x79fff3,
  reach: 0x7dff9a,
  foe: 0xff5a6e,
  core: 0xff9a3c,
  shot: 0xffe27a,
  terrain: 0xffffff,
  limit: 0x8fa3ad,
  shotMark: 3,
};

/** The fighter's own beams and muzzle flashes pass under overhead scenery, as the fighter does, but over every ship. */
const underpassDepth = overheadDepth - 0.05;
/** Enemy fire shows over anything the fighter flies under, so a bridge cannot hide it. */
const enemyFireDepth = overheadDepth + 0.05;
/** Cruise missiles have solid hulls, so they pass just under the shots, which stay in sight. */
const cruiseDepth = enemyFireDepth - 0.002;
/** While they climb from their silos they are still below every ship. */
const climbDepth = -0.45;
/** Ground enemies stand over the street and the tall pieces at its edge, under every ship and shot. */
const groundDepth = -1.39;
/** The super bomb burns over the scenery and the ships, but under enemy fire, which stays legible beside it. */
const bombDepth = overheadDepth + 0.04;
const litDroneDepth = bombDepth + 0.005;

/** How long the display names a new gear or a bonus. */
const flightNoticeSeconds = 1;

/** One Reaper: its sprite and arrival, with its flight and attack state from src/reaper.ts. */
// A falling building jolts the view: [milliseconds, share of the view].
const lessons = [
  "Steer · left stick or drag",
  "Hold B · continuous cannon fire",
  "Hold Y · homing missiles",
  "Tap X · cycle drone formations",
];
// How far drones hold from the fighter's centre, so they clear its nose and wings (it doubled in size on
// 2026-12-15; the old distances were 30, 32 and 27).
const shipLimits = fighterLimits(playfieldWidth, playfieldHeight);

/** The hue of the first enemy locked; each one after takes its own. */
const firstHue = 0.44;
/** What the controller's Start is called among the things that can pause. */
const startButton = "start";
/** The build as the lettering can draw it, which has no lower case, middle dot or colon. */
const buildName = `V${__FLIGHT_BUILD__.version} - ${__FLIGHT_BUILD__.commit} - ${__FLIGHT_BUILD__.builtAt.slice(0, 10)}`;
/** The tally and the pause menu over a flight: dark enough to read on, and under the arcade display. */
const tallyInk = { depth: 14, shade: 0x02060a, shadeAlpha: 0.72 };
type FlightTallyUp = Parameters<typeof tallyPicture>[0] & {
  choices: ReturnType<typeof tallyChoices>;
  ink: Phaser.GameObjects.Graphics;
  /** Whether the long report is open over it. */
  details: boolean;
};
/** Over the arriving fighter, and under the arcade display. */
const stageCardDepth = 11;
/** Where a continued run takes up again: the start of a district, or the Super Warden. */
type ContinuePoint = { time: number; boss: boolean };

class FlightScene extends Phaser.Scene implements BossContext {
  constructor() {
    super(sceneKeys.flight);
  }

  ship!: Phaser.GameObjects.Image;
  /** What outlives the scene: the score, the counters and the fighter's weapons. */
  private run!: RunState;
  /** The flight flies itself and does not count. Set as each flight starts. */
  demo = false;
  /** The demo opened from the title's Test menu, which the bomb button ends. */
  private demoFromTitle = false;
  /** Set on attract mode's flights, with how long this one has flown. Any press ends it. */
  private attract?: AttractState;
  private attractInk?: Phaser.GameObjects.Graphics;
  /** Flies attract mode's demo in the player's place. */
  private pilot?: PilotState;
  /** The district attract mode's demo opens in. */
  private stop?: DistrictId;
  private anyInput = new AnyInput();
  private demoTime = 0;
  private pickupGuide?: Phaser.GameObjects.Graphics;
  private pickupCollectedAt?: number;
  private lesson = -1;
  private introTime = 0;
  private arrival?: Phaser.GameObjects.Graphics;
  /** The stage's name over the arrival, on flights that show one. */
  private stageCard?: { card: StageCard; ink: Phaser.GameObjects.Graphics };
  private pods: Phaser.GameObjects.Image[] = [];
  /**
   * Set while the ship is destroyed and the new fighter has not arrived (src/respawn.ts). The hidden
   * `ship` waits where it will arrive, so enemies aim there and the drones gather there.
   */
  private respawn?: Respawn;
  private respawnInk!: Phaser.GameObjects.Graphics;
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
  private displayInk!: Phaser.GameObjects.Graphics;
  /** The display as last drawn, so it is redrawn only when something on it changes. */
  private shownDisplay = "";
  private stageTitle = "";
  /** Read once, so that where it cannot be saved the list still goes on for as long as the page is open. */
  private scores = readScores(browserStorage());
  /** The initials given last, kept here too in case they cannot be saved. */
  private lastInitials = readSaved(browserStorage(), saveKeys.initials);
  private strip = new FormationStrip();
  private hitInk!: Phaser.GameObjects.Graphics;
  /** The terrain as of the last simulated step, kept so the overlay can be drawn after every position has settled. */
  private hitAreaTerrain?: { obstacles: readonly Obstacle[]; elapsed: number; shift: number };
  private missileSide: 1 | -1 = -1;
  private lockColors = new Map<Phaser.GameObjects.Image, number>();
  private nextHue = firstHue;
  private actors: Phaser.GameObjects.Image[] = [];
  private pickupInk!: Phaser.GameObjects.Graphics;
  // Every enemy the radar has swept, oldest first. A volley is shared among them.
  private missileLocks: Phaser.GameObjects.Image[] = [];
  private radarSeconds = 0;
  private playerInput = new PlayerInput({
    paused: () => this.paused,
    demo: () => this.demo,
    cleared: () => this.cleared || this.lost,
    pageOwnsKey: (event) => {
      // A letter of someone's initials must not also hide the controls or spend a bomb.
      if (this.reader.typing) return true;
      const focused = event.target instanceof HTMLElement ? event.target : undefined;
      const dialogOpen = Boolean(document.querySelector("dialog[open]"));
      return keyBelongsToPage(focused?.tagName, Boolean(focused?.isContentEditable), event.code, dialogOpen);
    },
    pausePress: (code) => this.pausePress(code),
    pauseRelease: (code) => this.pauseRelease(code),
    pauseCancel: () => this.pauseButton.cancel(),
    cycleFormation: () => !this.pauseMenu && this.cycleFormation(),
    cycleGear: () => !this.pauseMenu && this.cycleGear(),
    fireBomb: () => this.askForBomb(),
    toggleControls: () => this.toggleControls(),
  });
  private controlsOverride?: boolean;
  private lastPadConnected?: boolean;
  /** Whether this flight had a controller on the frame before, so that losing it can pause. */
  private padFlew = false;
  private lockCuePlayed = false;
  /** A shot hit the fighter in this step and its cue has not played yet. */
  private shotCueDue = false;
  private wing = new DroneWing();
  // What the drone wing asks of the scene; `ship` follows the fighter sprite, which create() replaces.
  private droneContext: DroneContext = ((scene: FlightScene) => ({
    get ship() {
      return scene.ship;
    },
    spawnDrone: (x: number, y: number) => beam(scene, x, y, "double"),
    burst: (x: number, y: number) => scene.burst(x, y),
    signalLock: () => scene.signalLock(),
    halfWidth: (actor: Phaser.GameObjects.Image) => scene.halfWidth(actor),
    isGround: (actor: Phaser.GameObjects.Image) => scene.bastionHandler.owns(actor) || scene.groundHandler.owns(actor),
    hazards: () => scene.cruiseHandler.diving().map((missile) => missile.sprite),
    // A cruise missile that meets a drone bursts on it, as the round it replaced was taken by the drone.
    struck: (actor: Phaser.GameObjects.Image) => {
      if (scene.cruiseHandler.owns(actor)) scene.cruiseHandler.hit(actor, survivalRules.contactDamage, scene);
    },
  }))(this);
  private formationHeld = false;
  /** The gear flown. */
  private gear = middleGear;
  private gearHeld = false;
  /** A new gear or a bonus, named on the display for a moment. A costly hit is named over it. */
  private flightNotice = { text: "", seconds: 0 };
  /** What the last costly hit did, named on the display for a moment. */
  private hitNotice = { text: "", seconds: 0 };
  /** Seconds the shield's ring still shows round the fighter. */
  private shieldRingSeconds = 0;
  /** A bomb was asked for and goes off in the next simulated step. */
  private bombDue = false;
  private bombHeld = false;
  private bombBlast?: BombBlast;
  /** The enemies this blast has struck, each only once. */
  private bombStruck = new Set<Phaser.GameObjects.Image>();
  private bombInk!: Phaser.GameObjects.Graphics;
  /** The drones drawn again over the light, which would otherwise hide them. */
  private litDroneInk!: Phaser.GameObjects.Graphics;
  private beams = new DroneBeams();
  // What the drone beams ask of the scene; `stats` follows the run's, which init() replaces.
  private beamContext: BeamContext = ((scene: FlightScene) => ({
    addInk: () => scene.add.graphics().setDepth(underpassDepth),
    get stats() {
      return scene.stats;
    },
    volleyCue: () => scene.combatAudio.projectile("beam"),
    damageEnemy: (actor: Phaser.GameObjects.Image, damage: number) => scene.damageEnemy(actor, damage),
    damageBuilding: (obstacle: Obstacle, damage: number, elapsed: number) =>
      scene.damageBuilding(obstacle, damage, elapsed),
    terrainImpact: (from: Point, to: Point, fraction: number) => scene.terrainImpact(from, to, fraction),
    shotDestroyed: (shot: EnemyShot) => scene.endEnemyShot(shot),
    halfWidth: (actor: Phaser.GameObjects.Image) => scene.halfWidth(actor),
    halfHeight: (actor: Phaser.GameObjects.Image) => scene.halfHeight(actor),
    isHazard: (actor: Phaser.GameObjects.Image) => scene.cruiseHandler.owns(actor),
  }))(this);
  private dropIndex = 0;
  private status = document.getElementById("controller")!;
  /** Version, commit, speed, render scale and build time, so feedback can name the build. */
  private buildLine = "";

  private marks: Phaser.GameObjects.Image[] = [];
  private farBanks: Phaser.GameObjects.Image[] = [];
  private city?: City;
  private farScroll = 0;
  private reaperHandler = new ReaperHandler();
  private bastionHandler = new BastionHandler();
  private groundHandler = new GroundHandler(() => beam(this, 0, -100, "raider").setAlpha(0));
  private groundInk!: Phaser.GameObjects.Graphics;
  private cruiseHandler = new CruiseHandler();
  private curtainGates = new CurtainGates();
  private stalkerHandler = new StalkerHandler(enemySpeeds.stalker, enemyWidths.stalker);
  private strikerHandler = new StrikerHandler(enemySpeeds.striker, enemyWidths.striker);
  private scoutHandler = new ScoutHandler(enemySpeeds.scout, enemyWidths.scout);
  /** The scouts sent into a thin sky, a handler for each flight (src/reinforcements.ts). */
  private reserveScouts = reinforcementSets.map(() => new ScoutHandler(enemySpeeds.scout, enemyWidths.scout));
  private reinforcements = new Reinforcements();
  private bridge!: Phaser.GameObjects.Image;
  private shots: Phaser.GameObjects.Image[] = [];
  /** One sprite for each chip that can fall at once, hidden while it is not falling. */
  private chips: Phaser.GameObjects.Image[] = [];
  // How far the overhead scenery has faded for the boss fight, from 0 shown to 1 gone.
  private overheadHidden = 0;
  // Hits still flash and count, but cost the fighter nothing (a tune panel switch).
  private invulnerable = false;
  /** The last life is gone. The ship does not come back, and the world flies on until the tally. */
  private lost = false;
  /** Set once the run is over, with the seconds left until its tally. */
  private ending?: { kind: RunEnd; seconds: number };
  /** What the flight came to, once it has ended and the tally is up. */
  private tally?: FlightTallyUp;
  /** This flight's place in the high scores, from 0, once it has ended and made one. */
  private rank?: number;
  /** The screens that ask for that place's initials, between the tally's lines and its choices. */
  private initials?: InitialsScreens;
  /** What the lives left were worth when the run was cleared. */
  lifeBonus = 0;
  /** Set on a flight that goes on with a lost run, and where that run was lost. */
  private continueFrom?: ContinuePoint;
  private lostAt?: ContinuePoint;
  private patrolHandler = new PatrolHandler();
  private hangarInk!: Phaser.GameObjects.Graphics;
  private hangarDoorInk!: Phaser.GameObjects.Graphics;
  /** The Warden seen in the bay before it launches. It is only a picture: nothing can lock or hit it. */
  private waitingWarden!: Phaser.GameObjects.Image;
  /** Whether the hangar on screen is launching a Warden, so its doors open. */
  private hangarLaunching = false;
  /** What the current pass sends: its script, or nothing if the sky was still full as it began (src/pacing.ts). */
  private sent?: { pass: number; roster: Roster };
  private frigateHandler = new FrigateHandler(enemySpeeds.frigate, enemyWidths.frigate);
  private raiderHandler = new RaiderHandler(enemySpeeds.raider, enemyWidths.raider);
  /** The second raider of a pair: it follows the first in from the other side, from Arc Reactor on. */
  private raiderWing = new RaiderHandler(enemySpeeds.raider, enemyWidths.raider);
  /** Seconds until the second raider follows, once the first is in; undefined when none is to follow. */
  private wingFollows: number | undefined;
  /** The types a thin sky has called for that have not set out yet (src/reinforcements.ts). */
  private called: Record<ReserveType, boolean> = { raider: false, strikers: false, frigate: false, stalkers: false };
  private retreatOrigins = new Map<Phaser.GameObjects.Image, number>();
  private flashes = new HitFlashes<Phaser.GameObjects.Image>();
  private bossHandler = new BossHandler();
  private untilBoss = routeSeconds;
  private startTime = 0;
  private valleyShift = 0;
  private valleyInk!: Phaser.GameObjects.Graphics;
  private struckObstacles = new Set<number>();
  private buildings = new ValleyBuildings();
  private bossPractice = false;
  private simRemainder = 0;
  private cleared = false;
  private enemyArtInk!: Phaser.GameObjects.Graphics;
  stageInk!: Phaser.GameObjects.Graphics;
  private carrierTime = 0;
  private carrierHandler = new CarrierHandler(enemySpeeds.carrier, enemyWidths.carrier);
  /**
   * The second of the two carriers that set out right before the Super Warden (stepLastCarriers),
   * crossing from the other side below the first: two chips to take into the fight (Edward, 2026-12-27).
   */
  private lastCarrierHandler = new CarrierHandler(enemySpeeds.carrier, enemyWidths.carrier, lastCarriers.lift);
  /** True while the two last carriers are flying. */
  private lastCarriersOut = false;
  /** Asked in this order which one owns a struck enemy; the order is behaviour (agents/enemy-handlers-plan.md). */
  private readonly hitOrder: readonly EnemyHandler<BossContext>[] = [
    this.reaperHandler,
    this.bastionHandler,
    this.groundHandler,
    this.cruiseHandler,
    this.stalkerHandler,
    this.strikerHandler,
    this.scoutHandler,
    ...this.reserveScouts,
    this.bossHandler,
    this.carrierHandler,
    this.lastCarrierHandler,
    this.patrolHandler,
    this.frigateHandler,
    this.raiderHandler,
    this.raiderWing,
  ];
  /** How each chip moves besides falling, in the order of `chips`. */
  private chipMotions: ChipMotion[] = [];
  private paused = false;
  /** Seconds the flight has been paused, for the word that says so. */
  private pausedSeconds = 0;
  private pauseButton = new PauseButton();
  /** The menu a long press opens over a paused flight. */
  private pauseMenu?: PauseMenu;
  /** What a pause draws, made as it starts. */
  private pauseInk?: Phaser.GameObjects.Graphics;
  // True until Start is seen up, so a press held across a new flight's start does not pause the new flight.
  private startWasHeld = true;
  mirrored = false;
  /** How strongly the other enemies fear the patrol Warden, and where it is (issue #57). */
  private wardenFear: WardenFear = noWardenFear;
  private ledges: Phaser.GameObjects.Image[] = [];
  private ledgeScroll = 0;
  private combatAudio = combatAudio;
  // `missileAge` marks a missile: seconds since launch, for its exhaust and trail.
  private enemyShots: EnemyShot[] = [];
  /** Projectiles just destroyed, still glowing or exploding. */
  private shotEnds: ShotEnd[] = [];
  private shotEndInk!: Phaser.GameObjects.Graphics;
  private enemyMissileInk!: Phaser.GameObjects.Graphics;
  private cannonTrigger = restedCannon;
  private reader = new MenuReader();
  private cannonInk = new Map<Phaser.GameObjects.Image, Phaser.GameObjects.Graphics>();

  /** The score and the flight's counters, read from the run. */
  get score() {
    return this.run.score;
  }
  get stats() {
    return this.run.stats;
  }

  get continuesUsed() {
    return this.run.continuesUsed;
  }
  /** Whether the demo teaches: its lessons hold the triggers, and nothing it meets costs it anything. */
  private get lessonsOn() {
    return this.demo && this.attract?.phase !== "demo";
  }

  /** Whether there is no ship to fly, hit or fire from: a new one is on its way, or the run is lost. */
  private get shipAway() {
    return Boolean(this.respawn) || this.lost;
  }

  /** Phaser calls this before create(). A continue hands over the run to go on with; otherwise a new one starts. */
  init(data: { run?: RunState; from?: ContinuePoint; demo?: boolean; attract?: AttractFlight; stop?: DistrictId }) {
    this.demo = data.demo ?? opened === "demo";
    this.demoFromTitle = data.demo ?? false;
    this.attract = data.attract && attractStart(data.attract);
    this.stop = data.stop;
    this.run = data.run ?? newRun();
    if (this.attract) this.run.lives = demoLives;
    this.continueFrom = data.from;
  }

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
    const scoutsOf = (flights: Readonly<Record<string, readonly ScoutFlight[]>>) =>
      Object.entries(flights).flatMap(([set, flown]) =>
        flown.flatMap((flight) =>
          flightShips(flight).map(({ entry, altitude, slot }) => ({
            set: set as Scout["set"],
            entry,
            fromRight: flight.fromRight,
            altitude,
            path: flight.path,
            slot,
            leader: slot.index === 0,
            down: false,
            sprite: beam(this, 0, 0, scoutSkin(flight.path))
              .setFlipX(flight.fromRight)
              .setVisible(false)
              .setScale(scoutScale),
          })),
        ),
      );
    this.scoutHandler.reset();
    this.reserveScouts.forEach((handler) => handler.reset());
    this.scoutHandler.scouts = scoutsOf(scoutFlights);
    this.reserveScouts.forEach((handler, i) => {
      const set = reinforcementSets[i];
      handler.scouts = scoutsOf({ [set]: reinforcementFlights[set] });
    });
    this.reinforcements.reset();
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
    this.paused = false;
    this.pauseMenu = undefined;
    this.pauseInk = undefined;
    this.pauseButton.cancel();
    this.padFlew = false;
    this.labelPauseButton();
    this.frigateHandler.sprite = beam(this, -20, 94, "frigate").setVisible(false);
    this.frigateHandler.sprite.setScale(hullScale(this.frigateHandler.sprite.width, "frigate", enemyWidths.frigate));
    this.patrolHandler.sprite = beam(this, 180, -40, "warden").setVisible(false);
    this.patrolHandler.sprite.setScale(hullScale(this.patrolHandler.sprite.width, "warden", patrolWidth));
    this.raiderHandler.sprite = beam(this, 180, -75, "raider");
    this.raiderHandler.sprite.setScale(hullScale(this.raiderHandler.sprite.width, "raider", enemyWidths.raider));
    this.raiderHandler.reset();
    this.raiderWing.sprite = beam(this, 180, -75, "raider").setVisible(false);
    this.raiderWing.sprite.setScale(hullScale(this.raiderWing.sprite.width, "raider", enemyWidths.raider));
    this.raiderWing.reset();
    this.wingFollows = undefined;
    this.called = { raider: false, strikers: false, frigate: false, stalkers: false };
    this.retreatOrigins.clear();
    this.bossHandler.sprite = beam(this, 180, -30, superWardenStages[0]).setVisible(false);
    // Made between its hull and the fighter at the same depth, so it lies over the one and under the other.
    this.bossHandler.parts = this.add.graphics().setVisible(false);
    this.bossHandler.meter = this.add.graphics().setDepth(1);
    // Just below the Warden, so its beam comes out from under the hull.
    this.bossHandler.beam = this.add.graphics().setDepth(-0.05);
    const encounter = new URLSearchParams(location.search).get("encounter");
    this.bossPractice = this.continueFrom?.boss ?? encounter === "boss";
    this.startTime = this.continueFrom?.time ?? encounterStart(this.stop ?? encounter);
    this.untilBoss = routeSeconds - this.startTime;
    // A flight's first pass flies its script: nothing of this flight is in the sky yet.
    const firstPass = Math.floor(this.startTime / passSeconds);
    this.sent = { pass: firstPass, roster: passRoster(firstPass) };
    this.raiderHandler.sprite.setVisible(this.roster().raider);
    this.struckObstacles.clear();
    this.buildings.reset();
    this.valleyShift = 0;
    this.endBomb();
    this.bombHeld = false;
    this.bombInk = this.add.graphics().setDepth(bombDepth).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.litDroneInk = this.add.graphics().setDepth(litDroneDepth).setVisible(false);
    this.respawn = undefined;
    this.respawnInk = this.add.graphics().setVisible(false);
    this.valleyInk = this.add.graphics().setDepth(-1.25);
    this.stageTitle = this.bossPractice ? bossStageTitle : routeSection(this.startTime).sector;
    this.simRemainder = 0;
    this.cleared = false;
    this.bossHandler.reset();
    this.stageInk = this.add.graphics().setDepth(-0.5);
    this.enemyMissileInk = this.add.graphics().setDepth(-0.5);
    this.shotEnds = [];
    // Under the fighter and the shots still flying, so neither is hidden.
    this.shotEndInk = this.add.graphics().setDepth(-0.35).setBlendMode(Phaser.BlendModes.ADD);
    this.enemyArtInk = this.add.graphics().setDepth(0.1);
    this.carrierTime = 0;
    this.carrierHandler.reset();
    this.carrierHandler.sprite = beam(this, carrierEntryX(enemyWidths.carrier), carrierRules.height, "carrier");
    this.carrierHandler.sprite.setScale(hullScale(this.carrierHandler.sprite.width, "carrier", enemyWidths.carrier));
    this.carrierHandler.sprite.setVisible(this.roster().carrier);
    this.lastCarriersOut = false;
    this.lastCarrierHandler.reset();
    this.lastCarrierHandler.sprite = beam(this, carrierEntryX(enemyWidths.carrier), carrierRules.height, "carrier");
    this.lastCarrierHandler.sprite
      .setScale(hullScale(this.lastCarrierHandler.sprite.width, "carrier", enemyWidths.carrier))
      .setVisible(false);
    this.chips = Array.from({ length: maxFallingChips }, () =>
      beam(this, 0, 0, "chip-cannon").setVisible(false).setAlpha(0),
    );
    this.chipMotions = this.chips.map(() => ({ drift: 0, rise: 0, spread: 0 }));
    this.pickupInk = this.add.graphics().setDepth(1);
    this.strikerHandler.reset(() => beam(this, 180, -100, "raider").setVisible(false));
    this.reaperHandler.reset(reaperArrivals(), () => beam(this, 180, -100, "warden").setVisible(false));
    this.bastionHandler.reset();
    this.groundHandler.reset();
    this.cruiseHandler.reset();
    this.curtainGates.reset();
    this.stalkerHandler.reset(() => beam(this, 180, -100, "raider").setVisible(false));
    this.actors = [
      ...this.reaperHandler.reapers.map((r) => r.sprite),
      ...this.strikerHandler.strikers.map((s) => s.sprite),
      this.bossHandler.sprite,
      this.carrierHandler.sprite,
      this.lastCarrierHandler.sprite,
      this.frigateHandler.sprite,
      this.patrolHandler.sprite,
      this.raiderHandler.sprite,
      this.raiderWing.sprite,
      ...this.scoutHandler.scouts.map((s) => s.sprite),
      ...this.reserveScouts.flatMap((handler) => handler.scouts.map((s) => s.sprite)),
    ];
    this.ship = beam(this, 180, 360, "fighter");
    this.missiles.clear();
    this.cannonInk.clear();
    this.lockColors.clear();
    this.flashes.clear();
    this.patrolHandler.reset();
    // On the ground: over the street, under the haze, every shot and every ship.
    this.hangarInk = this.add.graphics().setDepth(-1.45);
    this.groundInk = this.add.graphics().setDepth(groundDepth);
    this.waitingWarden = beam(this, 0, 0, "warden").setDepth(-1.44).setVisible(false);
    this.waitingWarden
      .setScale(hullScale(this.waitingWarden.width, "warden", patrolWidth * patrolRise(0)))
      .setTint(lightTint(patrolLight(0)));
    this.hangarDoorInk = this.add.graphics().setDepth(-1.43);
    this.hangarLaunching = false;
    this.wardenFear = noWardenFear;
    this.frigateHandler.reset();
    this.lockOverlay = this.add.graphics().setDepth(0.5);
    this.formationInk = this.add.graphics().setDepth(0.45);
    this.displayInk = this.add.graphics().setDepth(arcadeDisplay.depth);
    this.shownDisplay = "";
    this.hitInk = this.add.graphics().setDepth(hitAreaInk.depth);
    this.strip.reset();
    this.missileCooldown = 0;
    this.wing.reset();
    this.formationHeld = false;
    this.gear = middleGear;
    this.gearHeld = false;
    this.flightNotice = { text: "", seconds: 0 };
    this.hitNotice = { text: "", seconds: 0 };
    this.shieldRingSeconds = 0;
    this.dropIndex = 0;
    this.beams.reset();
    this.missileLocks = [];
    this.radarSeconds = 0;
    this.overheadHidden = 0;
    this.invulnerable = playtest.invulnerable;
    this.lost = false;
    this.ending = undefined;
    this.tally = undefined;
    this.rank = undefined;
    this.initials = undefined;
    this.reader.typing = false;
    this.lifeBonus = 0;
    this.lostAt = undefined;
    // The press that continued the run must not pause it.
    this.startWasHeld = true;
    this.hitAreaTerrain = undefined;
    redrawHitAreas = () => this.drawHitAreas();
    applyPlaytest = () => {
      this.invulnerable = playtest.invulnerable;
      // The loadout arrives with the fighter at the end of the descent.
      if (!this.arrival && !this.demo) this.setLoadout(playtest.loadout);
    };
    this.cannonTrigger = restedCannon;
    // A new flight on the same page starts as the page's first one does.
    this.missileSide = -1;
    this.nextHue = firstHue;
    this.lockCuePlayed = false;
    this.shotCueDue = false;
    this.pickupGuide = undefined;
    // The title shows the deck by its own rule; put back what was chosen in the flight.
    if (this.lastPadConnected !== undefined) this.syncControls();

    this.pods = [1, -1].map(() => beam(this, 0, 0, "wing-pod"));
    this.positionPods();
    this.addScore(0);
    this.introTime = this.demoTime = 0;
    this.lesson = -1;
    this.ship.setVisible(false);
    this.arrival = this.add.graphics().setDepth(10);
    drawArrival(this.arrival, 0);
    const card = stageCard({
      demo: this.demo,
      fromLink: opened !== "title",
      continued: this.continueFrom && this.stageTitle,
    });
    this.stageCard = card && { card, ink: this.add.graphics().setDepth(stageCardDepth) };
    this.pilot = this.attract?.phase === "demo" ? newPilot() : undefined;
    this.attractInk = this.attract && this.add.graphics().setDepth(tallyInk.depth);
    if (this.lessonsOn) {
      this.pickupGuide = this.add.graphics().setDepth(2);
      this.pickupCollectedAt = undefined;
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        document.getElementById("lesson")!.hidden = true;
      });
    }
    // Attract mode's flights end as a finger lands, before its click: a link put back by then would be followed.
    if (this.demo && !this.attract) {
      const link = document.querySelector<HTMLAnchorElement>("#mode")!;
      const { textContent, target } = link;
      const href = link.getAttribute("href")!;
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        link.setAttribute("href", href);
        Object.assign(link, { textContent, target });
      });
      link.textContent = "Play Surrender";
      link.href = location.pathname;
      link.target = "_self";
    }
    const { version, commit, builtAt } = __FLIGHT_BUILD__;
    this.buildLine = [
      `v${version}`,
      commit,
      `${flightSpeed} px/s`,
      `render ×${this.scale.width / playfieldWidth}`,
      builtAt,
    ].join("  ·  ");
    document.getElementById("build")!.textContent = this.buildLine;
  }

  update(_time: number, delta: number) {
    this.combatAudio.quietMusic(this.paused);
    this.combatAudio.music(
      musicMoodOf({
        ending: this.ending?.kind,
        untilBoss: this.untilBoss,
        district: routeSection(routeSeconds - this.untilBoss).id,
      }),
    );
    const pads = navigator.getGamepads?.() ?? [];
    const pad = Array.from(pads).find((controller) => controller?.connected);
    if (this.attract) {
      const { phase } = this.attract;
      this.attract = stepAttract(this.attract, delta / 1000, this.anyInput.read(pad));
      if (this.attract.phase !== phase) {
        this.showAttract(this.attract.phase);
        return;
      }
      if (this.attractInk) drawStrokes(this.attractInk.clear(), [], demoTexts(this.attract.seconds));
    }
    if (this.tally) {
      this.drawShotEnds(delta / 1000);
      this.drawArcadeDisplay();
      this.stepTally(this.tally, pad, delta / 1000);
      return;
    }
    const connected = Boolean(pad);
    if (this.lastPadConnected !== connected) {
      this.lastPadConnected = connected;
      this.controlsOverride = undefined;
      this.syncControls();
    }
    if (this.padFlew && !connected) {
      // Start is not let go by a controller that has gone; the press is off.
      this.pauseButton.cancel(startButton);
      this.startWasHeld = false;
      this.autoPause();
    }
    this.padFlew = connected;
    const startHeld = padHolds(pad, "pause");
    if (freshPress(startHeld, this.startWasHeld)) this.pausePress(startButton);
    if (!startHeld && this.startWasHeld) this.pauseRelease(startButton);
    this.startWasHeld = startHeld;
    this.stepPause(pad, delta / 1000);
    if (this.pauseMenu) {
      this.drawArcadeDisplay();
      return;
    }
    if (!this.paused) this.stepEnding(delta / 1000);
    if (this.cleared) {
      // Nothing flies any more, but the last explosions finish.
      this.drawShotEnds(this.paused ? 0 : delta / 1000);
      this.drawArcadeDisplay();
      return;
    }
    const formationHeld = padHolds(pad, "formation");
    if (freshPress(formationHeld, this.formationHeld)) this.cycleFormation();
    this.formationHeld = formationHeld;
    const gearHeld = padHolds(pad, "gear");
    if (freshPress(gearHeld, this.gearHeld)) this.cycleGear();
    this.gearHeld = gearHeld;
    const bombHeld = padHolds(pad, "bomb");
    if (freshPress(bombHeld, this.bombHeld) && !this.paused) this.askForBomb();
    this.bombHeld = bombHeld;
    const hitNotice = this.hitNotice.seconds > 0 ? this.hitNotice.text : undefined;
    const flightNotice = this.flightNotice.seconds > 0 ? this.flightNotice.text : undefined;
    this.drawArcadeDisplay(hitNotice ?? flightNotice);
    const message = this.paused
      ? "Paused"
      : pad
        ? "Controller detected"
        : this.playerInput.keyboardUsed
          ? keyboardHint
          : "Hold to fire · Drag to steer";
    if (message !== this.status.textContent) this.status.textContent = message;
    // Real time, so the speed chosen while paused is named for a moment and no longer.
    this.flightNotice.seconds = Math.max(0, this.flightNotice.seconds - delta / 1000);
    if (this.paused) {
      // The flight's own steps draw this; the formation can be changed without them.
      this.drawFormationHud(delta / 1000);
      return;
    }
    this.hitNotice.seconds = Math.max(0, this.hitNotice.seconds - delta / 1000);
    // Paused frames are not flight time, so they stay out of the meter.
    this.measureFrame();

    const stepped = fixedSteps(delta, this.simRemainder);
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
    for (let step = 0; step < stepped.steps && !this.cleared; step++) {
      this.advance(simStepMs);
      simulatedMs += simStepMs;
    }
    this.drawStageCard();
    this.drawShotEnds(simulatedMs / 1000);
    this.drawBomb();
    this.drawHitAreas();
    const elapsed = routeSeconds - this.untilBoss;
    this.hangarInk.clear();
    const hangar = hangarAge(elapsed);
    this.hangarDoorInk.clear();
    this.waitingWarden.setVisible(false);
    if (hangar !== undefined && !this.arrival) {
      const { hangarInk, hangarDoorInk, hangarLaunching, waitingWarden } = this;
      drawHangar(hangarInk, hangarDoorInk, hangar, doorsOpen(hangar, hangarLaunching), this.ship.x);
      const bay = hangarBay(hangar, this.ship.x);
      waitingWarden.setPosition(bay.x, bay.y).setVisible(wardenWaits(hangar, hangarLaunching));
    }
    if (!this.arrival)
      for (const curtain of silosInSight(elapsed)) {
        const { launching, launched } = this.curtainGates.battery(curtain);
        drawSilos(this.hangarInk, curtain, elapsed - curtain.time, launching, launched, this.ship.x);
      }
    this.groundInk.clear();
    if (!this.arrival) this.groundHandler.draw(this.groundInk, elapsed, this.ship.x);
    const descent = valleyDescent(elapsed);
    const camera = valleyCamera(elapsed, descent, this.ship.x);
    this.overheadHidden = overheadFade(this.overheadHidden, this.bossHandler.sprite.visible, simulatedMs / 1000);
    const overhead = 1 - this.overheadHidden;
    this.city?.draw(simulatedMs / 1000, this.ship.x, routeTime, descent, camera, overhead);
    this.marks.forEach((mark) => mark.setAlpha((this.city ? 0.28 : 1) * (1 - descent * 0.75)));
    this.ledges.forEach((ledge) => ledge.setAlpha(0.55 * (1 - descent)));
    this.bridge.setAlpha((this.city ? 0.6 : 1) * (1 - descent) * overhead);
    drawValleyObstacles(this.valleyInk, elapsed, this.valleyShift, camera, this.buildings);
    // Once the flight is cleared nothing steps the safe time, so the blink would freeze as it was.
    const blink = this.cleared ? 1 : safeBlink(this.run.fighter.safeSeconds);
    this.ship.setAlpha(blink);
    for (const pod of this.pods) pod.setAlpha(blink);
    this.drawRespawn();
  }

  /** The stage's name, until the fighter has arrived. */
  private drawStageCard() {
    if (!this.stageCard) return;
    const { card, ink } = this.stageCard;
    ink.clear();
    if (this.arrival) {
      drawStrokes(ink, [], stageCardTexts(card, stageCardOpacity(arrivalSeconds - this.introTime)));
      return;
    }
    ink.destroy();
    this.stageCard = undefined;
  }

  /** The new fighter on its way up, drawn as the model the arrival hands over to the sprite. */
  private drawRespawn() {
    this.respawnInk.clear().setVisible(Boolean(this.respawn));
    if (!this.respawn) return;
    const view = respawnView(this.respawn);
    if (view.phase !== "rising") return;
    drawFighterModel(this.respawnInk, {
      x: this.ship.x,
      y: view.y,
      yaw: 0,
      pitch: Math.PI / 2,
      roll: 0,
      scale: fighterScale,
      opacity: 1,
      thrust: 1,
      time: this.respawn.age,
    });
  }

  /**
   * Destroys the ship and sends for a new one. The safe time does not run until it arrives, so nothing
   * can strike the fighter while it is away.
   */
  private beginRespawn() {
    this.respawn = { age: 0 };
    this.takeShipAway();
  }

  /** Hides the ship, moves it to where the next one would arrive, and drops what it was aiming at. */
  private takeShipAway() {
    // Missiles still on the wing rails fly from where the ship was, not from where the next will be.
    for (const [shot, missile] of this.missiles) {
      if (missile.age >= missileRules.ignitionSeconds + railClearSeconds) continue;
      missile.age = missileRules.ignitionSeconds + railClearSeconds;
      shot.setRotation(missile.heading);
    }
    this.missileLocks = [];
    this.radarSeconds = 0;
    this.ship.setVisible(false);
    this.ship.y = respawnRules.restY;
    this.positionPods();
    this.wing.restartHistory();
  }

  private finishRespawn() {
    if (!this.respawn) return;
    this.respawn = undefined;
    this.ship.setVisible(true);
    this.positionPods();
  }

  private advance(deltaMs: number) {
    // Set again once this step has its terrain; a step that ends early (the arrival) shows no hit areas.
    this.hitAreaTerrain = undefined;
    const pads = navigator.getGamepads?.() ?? [];
    const pad = Array.from(pads).find((controller) => controller?.connected);
    this.lockCuePlayed = false;
    const seconds = deltaMs / 1000;
    if (this.respawn) {
      stepRespawn(this.respawn, seconds);
      if (respawnView(this.respawn).phase === "arrived") this.finishRespawn();
    } else if (!this.arrival) stepSafety(this.run.fighter, seconds);
    this.flashes.step(seconds, (actor) => actor.setTexture(actor.texture.key.replace(/-flash$/, "")));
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
      const fraction = Math.min(1, this.introTime / arrivalSeconds);
      drawArrival(this.arrival, fraction);
      if (fraction === 1) {
        this.arrival.destroy();
        this.arrival = undefined;
        this.ship.setVisible(true);
        if (this.continueFrom) this.setLoadout(this.carriedLoadout());
        else if (this.pilot) this.setLoadout(demoLoadout);
        else if (!this.demo) this.setLoadout(playtest.loadout);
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
    this.stageTitle = this.untilBoss <= 0 ? bossStageTitle : section.sector;
    this.stageInk.clear();
    if (this.lessonsOn) this.updateDemo(seconds);
    const patrol = this.patrolHandler;
    // The Switchyard's last Warden does not follow the pilot down into the valley.
    if (previousElapsed < valleyStart && elapsed >= valleyStart) patrol.leave();
    const wardenOnScreen = patrol.sprite.visible && patrol.hp > 0;
    // The others clear the hangar as soon as its doors part, before the Warden is out (Edward, 2026-12-26).
    // Asked of the step before, so the fear holds through the step in which the Warden lifts off.
    const hangarNow = hangarAge(elapsed);
    const hangarBefore = hangarAge(previousElapsed);
    const emerging =
      hangarNow !== undefined && hangarBefore !== undefined && wardenWaits(hangarBefore, this.hangarLaunching);
    const feared = wardenOnScreen ? patrol.sprite : emerging ? hangarBay(hangarNow, this.ship.x) : undefined;
    this.wardenFear = stepWardenFear(this.wardenFear, feared, seconds);
    // Enemies, stage 1: the Super Warden once the route is flown; before that, the route's wave clock
    // drives the patrol's arrival, the frigate, raider, carrier, curtain gates and scouts, in that order.
    if (this.untilBoss <= 0) {
      this.bossHandler.step(seconds, this);
    } else if (this.untilBoss > 3) {
      const lastWaveTime = this.carrierTime;
      this.carrierTime = elapsed % passSeconds;
      const newWave = routeSection(previousElapsed) !== section || this.carrierTime < lastWaveTime;
      const roster = this.roster();
      if (newWave) {
        this.mirrored = !this.mirrored;
        // Each pass sends its own raider, strikers and stalkers from its start, where the script has them.
        this.raiderHandler.passBegins();
        this.strikerHandler.passBegins();
        this.stalkerHandler.passBegins();
      }
      const encounterBeat = lastWaveTime < 4 && this.carrierTime >= 4;
      const reaches = (time: number) => section.patrol && lastWaveTime < time && this.carrierTime >= time;
      // The hangar's doors stay shut while the Warden before is still flying (src/pacing.ts).
      if (reaches(hangarTimes.open)) this.hangarLaunching = wardenMayLaunch(this.patrolHandler.sprite.visible);
      if (reaches(hangarTimes.launch) && this.hangarLaunching)
        this.patrolHandler.arrive(this, hangarBay(this.carrierTime, this.ship.x));
      this.frigateHandler.step(
        seconds,
        {
          arrives: (roster.frigate && encounterBeat) || this.called.frigate,
          mirrored: this.mirrored,
          contact: terrain.firstContact,
        },
        this,
      );
      this.called.frigate = false;
      this.stepRaiders(seconds, roster.raider, elapsed, terrain.firstContact);
      // Once the two last carriers are out, their own clock flies this one (stepLastCarriers).
      if (!this.lastCarriersOut) {
        this.carrierHandler.step(
          {
            newWave,
            waveTime: this.carrierTime,
            // The last pass has no carrier of its own: two set out later in it (stepLastCarriers).
            roster: roster.carrier && elapsed < lastPassStart,
            mirrored: this.mirrored,
            contact: terrain.firstContact,
          },
          this,
        );
      }
      this.curtainGates.step(
        seconds,
        {
          elapsed,
          previousElapsed,
          wardenOnScreen,
        },
        this,
      );
      const flown = {
        course: { bend: section.bend, arcs: section.scoutArcs, depth: section.depth },
        contact: terrain.firstContact,
      };
      this.scoutHandler.step(
        {
          newWave,
          waveTime: this.carrierTime,
          lastWaveTime,
          roster: roster.scouts,
          mirrored: this.mirrored,
          ...flown,
        },
        this,
      );
      const allowed = !this.lessonsOn && mayReinforce(elapsed, section.patrol);
      const { sent, clocks } = this.reinforcements.step(
        seconds,
        this.crowdSample().ships,
        allowed,
        flown.course,
        { thinSky: thinSkyAt(elapsed), thinSeconds: pacingRules.thinSeconds },
        reserveTurns[section.id],
        (type) => this.reserveReady(type, elapsed),
        enemySpeeds.scout,
      );
      if (sent && sent in this.called) this.callReserve(sent as ReserveType);
      this.reserveScouts.forEach((handler, i) => handler.step({ ...clocks[i], contact: flown.contact }, this));
    }
    this.stepLastCarriers(previousElapsed, elapsed, terrain.firstContact);
    // Enemies, stage 2: in the last seconds before the Super Warden, everything on screen retreats upward,
    // except the two last carriers, which fly on across.
    if (this.untilBoss > 0 && this.untilBoss < 3) {
      for (const actor of new Set([...this.actors, ...this.stalkerHandler.stalkers.map((s) => s.sprite)])) {
        if (!actor.visible || this.isLastCarrier(actor) || this.groundHandler.owns(actor)) continue;
        if (!this.retreatOrigins.has(actor)) this.retreatOrigins.set(actor, actor.y);
        actor.y = retreatY(this.retreatOrigins.get(actor)!, this.untilBoss, actor.displayHeight / 2);
        if (actor.y + actor.displayHeight / 2 < 0) {
          actor.setVisible(false);
          this.invalidateTarget(actor);
        }
      }
    }
    this.pickupInk.clear();
    this.chips.forEach((chip, index) => {
      if (!chip.visible) return;
      stepChip(chip, this.chipMotions[index], seconds);
      if (!this.shipAway && chipReached(chip, this.ship)) {
        if (this.pickupGuide) this.pickupCollectedAt = this.demoTime;
        this.stats.chips++;
        this.addScore(chipRules.score);
        this.combatAudio.cue("pickup");
        this.applyChip(chipKindOf(chip.texture.key)!);
        this.positionPods();
        this.burst(chip.x, chip.y);
        chip.setVisible(false);
      } else if (chipLeft(chip)) {
        chip.setVisible(false);
      }
    });

    for (const chip of this.fallingChips())
      drawPickupChip(this.pickupInk, chip.x, chip.y, chip.texture.key, this.time.now);
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const shot = this.shots[i];
      const previousY = shot.y;
      const previousX = shot.x;
      const missile = this.missiles.get(shot);
      const ink = this.cannonInk.get(shot);
      if (missile) {
        const left = flyMissile(shot, missile, this.ship, seconds, () => {
          if (missile.target && !this.isLockable(missile.target)) missile.target = undefined;
          return missile.target;
        });
        this.drawMissileExhaust(shot, missile.exhaust, missileExhaustPower(missile.age));
        if (!left) continue;
        extendMissileTrail(missile.points, shot, missile.age);
        missile.trail.clear();
        drawMissileTrail(missile.trail, missile.points, missile.age);
      } else {
        const travel = cannonRules.speed * seconds;
        shot.x += Math.sin(shot.rotation) * travel;
        shot.y -= Math.cos(shot.rotation) * travel;
        if (ink) {
          ink.clear();
          drawBolt(ink, shot);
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
        if (missile && (blocked || hit || missile.age > missileRules.lifetimeSeconds)) {
          const fraction = (blocked ? wall : hit?.fraction) ?? 1;
          const at = { x: previousX + (shot.x - previousX) * fraction, y: previousY + (shot.y - previousY) * fraction };
          // A wall stops it dead; anything else leaves the explosion its momentum.
          const carried = blocked ? 0 : missileSpeed(missile.age - missileRules.ignitionSeconds);
          addShotEnd(
            this.shotEnds,
            "fighterMissile",
            at,
            Math.sin(shot.rotation) * carried,
            -Math.cos(shot.rotation) * carried,
          );
        }
        missile?.trail.destroy();
        missile?.exhaust.destroy();
        ink?.destroy();
        this.cannonInk.delete(shot);
        this.missiles.delete(shot);
        shot.destroy();
        this.shots.splice(i, 1);
      }
    }
    this.stepBomb(seconds);
    // Enemies, stage 3, after the pickup and the fighter's shots: strikers, stalkers, Reapers, the patrol, Bastions.
    if (this.untilBoss > 3) {
      this.strikerHandler.step(seconds, { untilBoss: this.untilBoss, squadron: () => this.answers("strikers") }, this);
      this.stalkerHandler.step(
        seconds,
        { elapsed: routeSeconds - this.untilBoss, untilBoss: this.untilBoss, wave: () => this.answers("stalkers") },
        this,
      );
      this.reaperHandler.step(seconds, { elapsed: routeSeconds - this.untilBoss, untilBoss: this.untilBoss }, this);
      const age = hangarAge(elapsed);
      this.patrolHandler.step(seconds, this, age === undefined ? undefined : hangarBay(age, this.ship.x));
    }
    this.cruiseHandler.step(seconds, terrain.firstContact, this);
    this.bastionHandler.step(
      seconds,
      {
        roofs: this.bastionRoofs(),
        roster: () => this.roster().bastions,
        makeGun: () => beam(this, 0, -100, "raider").setAlpha(0),
      },
      this,
    );
    // The demo's lessons are about the air.
    if (!this.lessonsOn)
      this.groundHandler.step(seconds, { elapsed, previousElapsed, active: this.untilBoss > 3 }, this);
    this.drawExpansionAirframes();
    if (!this.shipAway) this.updateMissileLock(seconds);
    this.drawFormationHud(seconds);
    const seen = this.actors.filter((actor) => !this.isHidden(actor));
    this.wing.step(seconds, this.strip.name, seen, this.enemyShots, this.droneContext);
    this.touchHulls();
    this.updateEnemyShots(seconds, terrain.firstContact);
    this.hitAreaTerrain = { obstacles: terrain.obstacles, elapsed, shift };
    // Enemies, stage 4, after enemy rounds move: the raider fires.
    this.raiderHandler.fire(seconds, this.untilBoss > 3, this);
    this.raiderWing.fire(seconds, this.untilBoss > 3, this);
    this.missileCooldown = Math.max(0, this.missileCooldown - seconds);
    const order = this.pilotOrder(seconds);
    const cannonHeld = Boolean(
      this.pilot
        ? order?.cannon
        : (this.lessonsOn && (this.lesson === 1 || (!!this.pickupGuide && !this.lowestChip()))) ||
            this.playerInput.drag ||
            this.playerInput.touchFiring("cannon-trigger") ||
            keyboardInput(this.playerInput.keysHeld).cannon ||
            padHolds(pad, "cannon"),
    );
    const trigger = cannonTrigger(this.cannonTrigger, cannonHeld, seconds);
    this.cannonTrigger = trigger;
    this.beams.update(seconds, terrain.firstObstacle, elapsed, this.actors, this.enemyShots, this.beamContext);
    this.beams.volley(seconds, cannonHeld, this.strip.name, this.wing.drones, this.wing.locks, this.beamContext);
    const previousShip = { x: this.ship.x, y: this.ship.y };
    if (!this.shipAway) this.steerShip(pad, seconds, order?.steer);

    for (const obstacle of terrain.obstacles) {
      if (
        this.struckObstacles.has(obstacle.entry) ||
        !hitsObstacle(obstacle, previousShip, this.ship, previousElapsed, elapsed, previousShift, shift)
      )
        continue;
      this.struckObstacles.add(obstacle.entry);
      this.strikeFighter("terrain");
    }

    const previousShots = this.shots.length;
    if (trigger.fires && !this.shipAway) {
      const barrels = cannonVolley(
        this.run.fighter.cannonLevel,
        this.ship,
        this.pods.filter((pod) => pod.visible),
      );
      this.stats.cannon.fired += barrels.length;
      barrels.forEach(({ x, y, angle }) => {
        const shot = beam(this, x, y, "bolt").setRotation(angle).setVisible(false);
        this.shots.push(shot);
        this.cannonInk.set(shot, this.add.graphics().setDepth(-1));
        const flash = this.add.graphics().setDepth(underpassDepth);
        drawMuzzleFlash(flash, x, y);
        this.tweens.add({ targets: flash, alpha: 0, duration: muzzleFlashMs, onComplete: () => flash.destroy() });
      });
      this.combatAudio.projectile("bolt");
    }
    const missileHeld =
      !this.pilot &&
      ((this.lessonsOn && this.lesson === 2) ||
        this.playerInput.drag ||
        this.playerInput.touchFiring("missile-trigger") ||
        keyboardInput(this.playerInput.keysHeld).missiles ||
        padHolds(pad, "missiles"));
    // With fireOnLock, volleys fire by themselves while the radar holds a lock (Edward's trial, 2026-12-15).
    // The lessons keep them for the missile lesson.
    const lockFires = missileRules.fireOnLock && (!this.lessonsOn || this.lesson === 2);
    const lockHeld = lockFires && this.missileLocks.some((lock) => this.isLockable(lock));
    if (!this.shipAway && (missileHeld || lockHeld) && this.run.fighter.missileLevel && this.missileCooldown <= 0) {
      this.launchMissiles(this.run.fighter.missileLevel);
      this.combatAudio.projectile("missiles");
      this.missileCooldown = missileRules.cooldownSeconds;
    }
    this.stats.fired += this.shots.length - previousShots;
    this.drawLocks();
  }

  /**
   * What attract mode's pilot does this step, from what it sees: nothing on a player's flight, or with no ship to
   * fly. Its formation and bomb are carried out here.
   */
  private pilotOrder(seconds: number) {
    if (!this.pilot || this.shipAway) return undefined;
    const seen = new Set([...this.actors, ...this.stalkerHandler.stalkers.map(({ sprite }) => sprite)]);
    const enemies = [...seen]
      .filter((actor) => actor.visible && inPlayfield(actor) && !this.isHidden(actor))
      .map((actor) => ({
        x: actor.x,
        y: actor.y,
        halfWidth: this.halfWidth(actor),
        solid: Boolean(this.ownerOf(actor).contactArea?.(actor)),
      }));
    const view = {
      ship: this.ship,
      limits: shipLimits,
      enemies,
      shots: this.enemyShots.map(({ sprite, vx, vy }) => ({ x: sprite.x, y: sprite.y, vx, vy })),
      chips: this.fallingChips(),
      bombs: this.run.bombs,
      safe: isSafe(this.run.fighter),
    };
    const order = flyPilot(this.pilot, view, seconds);
    if (order.formation) this.cycleFormation();
    if (order.bomb) this.bombDue = true;
    return order;
  }

  /** Asks for a super bomb, wherever the pilot is flying and none is burning. */
  private askForBomb() {
    // In attract mode this is one press among any, and `update` ends the flight for it.
    if (this.attract) return;
    if (this.demoFromTitle) {
      this.leaveDemo();
      return;
    }
    const flying = !this.arrival && !this.shipAway && !this.demo && !this.cleared;
    if (flying && !blastBurning(this.bombBlast)) this.bombDue = true;
  }

  private endBomb() {
    this.bombDue = false;
    this.bombBlast = undefined;
    this.bombStruck.clear();
  }

  /** Sets off a bomb that is due, then strikes what the blast reaches and moves it on. */
  private stepBomb(seconds: number) {
    if (this.bombDue) {
      this.bombDue = false;
      // The ship can be lost between the press and this step.
      if (!this.shipAway) this.setOffBomb();
    }
    const blast = this.bombBlast;
    if (!blast) return;
    // A hit can change the list of actors, so the blast goes through the list as it was.
    for (const actor of [...this.actors]) {
      if (!actor.visible || this.bombStruck.has(actor)) continue;
      const owner = this.ownerOf(actor);
      if (!blastTouches(blast, actor, owner.hitArea(actor))) continue;
      this.bombStruck.add(actor);
      // Not damageEnemy: that counts a shot's hit, and would raise the accuracy.
      if (owner === this.bossHandler) this.bossHandler.bombed(bombDamage(true), this);
      else owner.hit(actor, bombDamage(false), this);
      // Downing the Super Warden clears the field, the blast with it.
      if (this.cleared) return;
    }
    this.enemyShots = this.enemyShots.filter((shot) => {
      if (!blastTouches(blast, shot.sprite)) return true;
      this.endEnemyShot(shot);
      shot.sprite.destroy();
      return false;
    });
    this.bombBlast = stepBlast(blast, seconds);
  }

  /** Where the blast streams from: the nose, the pods shown, every missile rail and every drone in sight. */
  private bombMounts(): Point[] {
    const { x, y } = this.ship;
    const rails = missileVolley(maxWeaponLevel).map(({ rail }) => ({ x: x + rail.x, y: y + rail.y }));
    const flying = [...this.pods, ...this.wing.drones].filter((mount) => mount.visible);
    return [{ x, y: y - fighterNose }, ...rails, ...flying];
  }

  private drawBomb() {
    this.bombInk.clear().setVisible(Boolean(this.bombBlast));
    if (this.bombBlast) drawBombBlast(this.bombInk, this.bombBlast, this.bombMounts());
    const burning = blastBurning(this.bombBlast);
    this.litDroneInk.clear().setVisible(burning);
    if (!burning) return;
    for (const drone of this.wing.drones) if (drone.visible) drawLitDrone(this.litDroneInk, drone);
  }

  /**
   * The fighter flying into an enemy's core: the enemy takes damage, which destroys a small one, and the
   * fighter takes a hit. One contact a step is enough, because the hit starts the safe time.
   */
  private touchHulls() {
    if (this.arrival || this.lessonsOn || this.shipAway || this.invulnerable) return;
    if (this.cleared || isSafe(this.run.fighter)) return;
    for (const actor of this.actors) {
      if (!actor.visible) continue;
      const owner = this.ownerOf(actor);
      const area = owner.contactArea?.(actor);
      if (!area || !touchesHull(this.ship, actor, area, fighterContactRadius)) continue;
      // Not damageEnemy: ramming is not a shot, and must not raise the accuracy.
      owner.hit(actor, survivalRules.contactDamage, this);
      // Ramming the last of the Super Warden's health ends the flight in a win, not a lost ship.
      if (!this.cleared) this.strikeFighter("hull");
      return;
    }
  }

  private setOffBomb() {
    const blast = fireBomb(this.run, { x: this.ship.x, y: this.ship.y - fighterNose });
    if (!blast) return;
    this.bombBlast = blast;
    this.bombStruck.clear();
    shelterFighter(this.run.fighter);
    this.combatAudio.bomb();
    const camera = this.cameras.main;
    // Forced, so a smaller flash or shake already under way does not swallow the bomb's.
    camera.flash(bombFlashMs, 255, 255, 255, true);
    camera.shake(bombShake.ms, shakeIntensity(bombShake.reach, camera.zoom), true);
  }

  /** Whether the pilot can change gear. The demo flies itself at the fighter's own speed. */
  private gearsOn() {
    return !this.demo;
  }

  private cycleGear() {
    if (!this.gearsOn()) return;
    this.gear = nextGear(this.gear);
    this.flightNotice = { text: gearNotice(this.gear), seconds: flightNoticeSeconds };
  }

  /** `ordered` is the way attract mode's pilot steers, and then nothing else does. */
  private steerShip(pad: Gamepad | null | undefined, seconds: number, ordered?: Direction) {
    const keys = keyboardInput(this.playerInput.keysHeld);
    let speed = fighterSpeed(this.gear);
    let { x, y } = steerDirection({
      pad: padDirection(pad),
      keys,
      touch: this.playerInput.touch,
      drag: this.playerInput.drag,
    });
    if (ordered) {
      speed = flightSpeed;
      ({ x, y } = ordered);
    } else if (this.lessonsOn) {
      speed = flightSpeed;
      x = (180 + 105 * Math.sin(this.demoTime * 0.9) - this.ship.x) / 70;
      y = (345 + 36 * Math.cos(this.demoTime) - this.ship.y) / 70;
      if (this.pickupGuide) {
        const chased = this.lowestChip();
        x = ((chased ? chased.x : 180) - this.ship.x) / 24;
        y = ((chased ? chased.y : 350) - this.ship.y) / 24;
      }
    }
    const next = moveShip(this.ship, { x, y }, seconds, shipLimits, speed);
    if (next) {
      this.ship.x = next.x;
      this.ship.y = next.y;
      this.positionPods();
    }
  }

  addScore(points: number) {
    const flight = { demo: this.demo, invulnerable: this.invulnerable };
    addPoints(this.run, points, flight);
    // Once the run is over there is nothing left to live for: the clear bonus wins no lives.
    if (!this.ending && winLives(this.run, flight)) {
      this.combatAudio.cue("extend");
      this.flightNotice = { text: displayNotices.extend, seconds: extendNoticeSeconds };
    }
  }

  /** Only a flight begun from the title can enter the high scores (Edward, 2027-01-01: "title flights only"). */
  private get countsForList() {
    return opened === "title" && this.run.scoreCounted;
  }

  /** The score to beat: the list's first, or this flight's own once it is past that. */
  private get highScore() {
    return Math.max(this.scores[0]?.score ?? 0, this.countsForList ? this.run.score : 0);
  }

  /**
   * Puts an ended flight's score in the list and saves it, under the initials it will first be offered, so that
   * closing the page before others are given loses nothing. Returns its place, from 0, if it made one.
   */
  private enterList() {
    const rank = this.countsForList ? rankOf(this.scores, this.score) : undefined;
    if (rank === undefined) return undefined;
    const initials = startEntry(this.lastInitials).letters.join("");
    this.scores = enterScore(this.scores, { initials, score: this.score });
    saveScores(browserStorage(), this.scores);
    return rank;
  }

  /**
   * Ends the run: the tally follows after a moment. When the Super Warden falls everything stops; when
   * the last life goes, the world flies on without the fighter.
   */
  endRun(kind: RunEnd) {
    if (kind === "cleared") this.clearField();
    // Missiles still in flight can down the Super Warden after the last life is lost. The run stays lost.
    if (this.ending) return;
    this.ending = { kind, seconds: survivalRules.endSeconds[kind] };
    if (kind === "cleared") {
      if (!this.demo && !this.invulnerable) this.lifeBonus = this.run.lives * survivalRules.lifeBonus;
      if (this.lifeBonus) this.addScore(this.lifeBonus);
      return;
    }
    const elapsed = routeSeconds - this.untilBoss;
    const { id } = routeSection(elapsed);
    const boss = this.untilBoss <= 0;
    const district = districtStarts.find((start) => start.id === id);
    this.lostAt = { time: boss ? routeSeconds : (district?.time ?? 0), boss };
    this.lost = true;
    this.run.drones = this.wing.drones.length;
    for (const drone of this.wing.drones) {
      this.burst(drone.x, drone.y);
      drone.destroy();
    }
    this.wing.reset();
    this.beams.clear();
    this.endBomb();
    this.clearEnemyFire();
    this.takeShipAway();
  }

  /** Counts down to the tally once the run is over. */
  private stepEnding(seconds: number) {
    if (!this.ending) return;
    this.ending.seconds -= seconds;
    if (this.ending.seconds > 0) return;
    if (this.demo) {
      this.leaveDemo();
      return;
    }
    const { kind } = this.ending;
    this.rank = this.enterList();
    if (this.rank !== undefined) {
      this.initials = new InitialsScreens(startEntry(this.lastInitials), this.score, this.rank);
      this.reader.typing = true;
    }
    const lines = tallyLines({
      end: kind,
      score: this.score,
      stats: this.stats,
      lifeBonus: this.lifeBonus,
      continuesUsed: this.continuesUsed,
      rank: this.rank,
    });
    this.tally = {
      end: kind,
      lines,
      choices: tallyChoices(kind, canContinue(this.run), opened !== "title"),
      index: 0,
      seconds: 0,
      ink: this.add.graphics().setDepth(tallyInk.depth),
      details: false,
    };
    this.playerInput.clearTouch();
  }

  /**
   * Brings in the tally's lines, then a ranked flight's initials, then follows the choices. The long report, while
   * open, has every press.
   */
  private stepTally(tally: FlightTallyUp, pad: Gamepad | null | undefined, seconds: number) {
    const ready = tallySeconds(tally.lines);
    const arriving = tally.seconds < ready;
    tally.seconds += seconds;
    // A button still held from the fight, or pressed before the choices are up, chooses nothing.
    if (arriving) this.reader.open();
    const input = this.reader.read(pad, seconds);
    if (!arriving && this.initials) {
      const screens = this.initials;
      this.stepInitials(screens, input, seconds);
      this.drawOverFlight(tally.ink, screens.picture(this.scores));
      return;
    }
    const { press, tap } = input;
    if (tally.details) {
      if (press.confirm || press.back) this.closeReport();
    } else if (!arriving) {
      const tapped = tap && menuTap(tally.choices, tallyLayout(tally.choices), tap);
      const step = stepMenu(tally.choices, tapped?.index ?? tally.index, tapped?.press ?? press);
      tally.index = step.index;
      const chosen = step.events.find((event) => event.kind === "choose");
      if (chosen) this.takeTallyChoice(chosen.id as TallyChoice);
    }
    this.drawOverFlight(tally.ink, tallyPicture(tally));
  }

  private drawOverFlight(ink: Phaser.GameObjects.Graphics, { strokes, texts }: ScreenPicture) {
    ink.clear();
    this.shadePlayfield(ink);
    drawStrokes(ink, strokes, texts);
  }

  /** Follows the initials screens. What opened a screen, still held, does nothing in the one that follows. */
  private stepInitials(screens: InitialsScreens, input: MenuInput, seconds: number) {
    const step = screens.step(input, seconds);
    if (!step) return;
    this.reader.open();
    if (step === "closed") {
      this.initials = undefined;
      return;
    }
    this.reader.typing = false;
    this.lastInitials = screens.initials;
    this.scores = nameScore(this.scores, screens.rank, screens.initials);
    saveScores(browserStorage(), this.scores);
    writeSaved(browserStorage(), saveKeys.initials, screens.initials);
  }

  private takeTallyChoice(choice: TallyChoice) {
    if (choice === "continue") this.continueFlight();
    if (choice === "again") this.scene.restart({ demo: false });
    if (choice === "title") this.leaveToTitle();
    if (choice === "link") location.assign(flyAgainHref(location.search));
    if (choice === "details" && this.tally) {
      this.tally.details = true;
      this.reader.open();
      openDetails(this, this.tally.end);
    }
  }

  private closeReport() {
    if (!this.tally?.details) return;
    this.tally.details = false;
    this.reader.open();
    closeDetails();
  }

  /** Goes on to the next part of attract mode from one of its flights. */
  private showAttract(phase: AttractPhase) {
    if (phase === "lessons") this.scene.restart({ demo: true, attract: phase });
    else this.leaveToTitle(phase);
  }

  /** `attract` is what attract mode shows next, when a flight of its is what ends. */
  private leaveToTitle(attract?: AttractPhase) {
    this.scene.start(sceneKeys.title, { scores: this.scores, attract });
  }

  /** Attract mode goes on; the demo opened from the title goes back to it; the demo's own link starts over. */
  private leaveDemo() {
    if (this.attract) this.showAttract(following[this.attract.phase]);
    else if (this.demoFromTitle) this.leaveToTitle();
    else location.reload();
  }

  /** The weapons and drones a continued run takes up again. */
  private carriedLoadout(): Loadout {
    const { fighter, drones } = this.run;
    return { cannon: fighter.cannonLevel, missiles: fighter.missileLevel, drones };
  }

  /** Goes on with a lost run from the start of the district it was lost in. */
  private continueFlight() {
    if (!this.tally || !this.lostAt) return;
    continueRun(this.run);
    this.scene.restart({ run: this.run, from: this.lostAt });
  }

  /** Redraws the arcade display in the playfield when anything on it has changed. */
  private drawArcadeDisplay(notice?: string) {
    const state: DisplayState = {
      score: this.score,
      high: this.highScore,
      stage: this.ending?.kind === "cleared" ? clearedStageTitle : this.stageTitle,
      cannon: this.run.fighter.cannonLevel,
      missiles: this.run.fighter.missileLevel,
      drones: this.wing.drones.length,
      reserves: this.wing.reserves,
      bombs: this.lessonsOn ? undefined : this.run.bombs,
      hits: this.stats.hitsTaken,
      // Where hits cost nothing there are no lives to show, and the hits are counted as before.
      lives: this.invulnerable || this.lessonsOn ? undefined : this.run.lives,
      droneHealth: this.wing.drones.map((drone) => drone.hp),
      demo: this.demo,
      speed: this.gearsOn() ? gearLevel(this.gear) : undefined,
      notice,
    };
    const key = displayKey(state);
    if (key === this.shownDisplay) return;
    this.shownDisplay = key;
    drawDisplay(this.displayInk, state);
  }

  private updateDemo(seconds: number) {
    this.demoTime += seconds;
    if (this.pickupGuide) {
      const panel = document.getElementById("lesson")!;
      const collected = this.pickupCollectedAt !== undefined;
      const chased = this.lowestChip();
      const chasing = chased !== undefined;
      const focus = chased ?? this.carrierHandler.sprite;
      this.pickupGuide.clear();
      if (!collected && focus.visible) {
        const r = (chasing ? 13 : enemyWidths.carrier / 2 + 4) + 2 * Math.sin(this.demoTime * 6);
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
      if (next === 2) setWeapons(this.run.fighter, { cannon: this.run.fighter.cannonLevel, missiles: 2 });
      if (next === 3) {
        while (this.wing.drones.length < 3) this.wing.deploy(this.droneContext);
        this.cycleFormation();
      }
    }
  }

  /** The strip of formation pictograms at the foot of the playfield; up briefly after a change, then hidden. */
  private drawFormationHud(seconds: number) {
    this.strip.draw(this.formationInk, seconds, this.wing.drones.filter((drone) => drone.visible).length);
  }

  private cycleFormation() {
    const name = this.strip.cycle();
    document.getElementById("formation-name")!.textContent = name;
    this.combatAudio.voice(formationVoice[name]);
  }

  /** The ?tune "Show hit areas" overlay: every shape the collision code tests, drawn where it tests it. */
  private drawHitAreas() {
    const ink = this.hitInk.clear();
    if (!playtest.hitAreas || !this.hitAreaTerrain) return;
    const { obstacles, elapsed, shift } = this.hitAreaTerrain;
    const { own, reach, foe, core, shot, terrain, limit, width } = hitAreaInk;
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
      // The boxes would give a cloaked Reaper away.
      if (!actor.visible || this.isHidden(actor)) continue;
      const halfWidth = this.halfWidth(actor);
      const halfHeight = this.halfHeight(actor);
      ink.strokeRect(actor.x - halfWidth, actor.y - halfHeight, halfWidth * 2, halfHeight * 2);
    }
    ink.lineStyle(width, core, 1);
    for (const actor of this.actors) {
      const area = actor.visible ? this.ownerOf(actor).contactArea?.(actor) : undefined;
      if (!area) continue;
      ink.strokeRect(actor.x - area.halfWidth, actor.y - area.halfHeight, area.halfWidth * 2, area.halfHeight * 2);
    }
    ink.lineStyle(width, shot, 1);
    for (const { sprite } of this.enemyShots) ink.strokeCircle(sprite.x, sprite.y, hitAreaInk.shotMark);
    if (!this.ship.visible) return;
    // Terrain first, so the shot circle shows on top while the two are the same size.
    ink.lineStyle(width, terrain, 1);
    ink.strokeCircle(this.ship.x, this.ship.y, fighterTerrainRadius);
    ink.lineStyle(width, core, 1);
    ink.strokeCircle(this.ship.x, this.ship.y, fighterContactRadius);
    ink.lineStyle(width, own, 1);
    ink.strokeCircle(this.ship.x, this.ship.y, fighterRules.shotRadius);
    const droneRadius = this.strip.name === "Defensive" ? droneGuardRadius : droneHitRadius;
    for (const drone of this.wing.drones) if (drone.visible) ink.strokeCircle(drone.x, drone.y, droneRadius);
    // In Defensive, a shot inside this circle sends a drone to ram it.
    if (this.strip.name === "Defensive" && this.wing.drones.some((drone) => drone.visible))
      ink.strokeCircle(this.ship.x, this.ship.y, droneRules.ramRadius);
    ink.lineStyle(width, reach, 1);
    for (const chip of this.fallingChips()) ink.strokeCircle(chip.x, chip.y, pickupRadius + fighterPickupReach);
  }

  /** Feeds the ?tune frame meter with the unsmoothed frame time. */
  private measureFrame() {
    if (!frameMeter) return;
    const before = frameMeter.lastSecond;
    frameMeter.record(this.game.loop.rawDelta, this.arrival ? arrivalSecond : routeSeconds - this.untilBoss);
    if (frameMeter.lastSecond && frameMeter.lastSecond !== before) tunePanel?.showFrames(frameMeter.lastSecond);
  }

  /**
   * For tools/trace: what is flying inside the playfield now. `kinds` counts the kinds of ship among them.
   * Ground enemies, cruise missiles and the Super Warden are left out: none is a ship of a wave. `heavies` counts the patrol
   * Warden and the Reapers, which are also among the ships.
   */
  crowdSample() {
    const flying = (sprite: Phaser.GameObjects.Image) =>
      sprite.visible && sprite.x >= 0 && sprite.x <= playfieldWidth && sprite.y >= 0 && sprite.y <= playfieldHeight;
    const kinds = new Set<unknown>();
    let ships = 0;
    for (const actor of new Set([...this.actors, ...this.stalkerHandler.stalkers.map((s) => s.sprite)])) {
      if (!flying(actor)) continue;
      const owner = this.hitOrder.find((handler) => handler.owns(actor));
      // Ground enemies, cruise missiles and the Super Warden are not ships of a wave.
      const grounded = owner === this.bastionHandler || owner === this.groundHandler;
      if (!owner || grounded || owner === this.cruiseHandler || owner === this.bossHandler) continue;
      ships++;
      // A second handler of the same ship is not another kind.
      if (owner === this.lastCarrierHandler) kinds.add(this.carrierHandler);
      else if (this.reserveScouts.some((handler) => handler === owner)) kinds.add(this.scoutHandler);
      else kinds.add(owner);
    }
    const warden = this.patrolHandler.sprite;
    const heavies =
      (flying(warden) && this.patrolHandler.hp > 0 ? 1 : 0) +
      this.reaperHandler.reapers.filter((reaper) => flying(reaper.sprite)).length;
    return { ships, kinds: kinds.size, heavies };
  }

  /** The heavy types in the sky now, with the Warden or Reaper the pass `elapsed` seconds in is bringing (src/pacing.ts). */
  private heavySky(elapsed: number): Set<HeavyType> {
    const flying = (sprite: Phaser.GameObjects.Image) => sprite.visible;
    const sky = new Set<HeavyType>(
      passHeavies(Math.floor(elapsed / passSeconds)).filter((type) => type === "warden" || type === "reaper"),
    );
    if (flying(this.patrolHandler.sprite) && this.patrolHandler.hp > 0) sky.add("warden");
    if (this.reaperHandler.reapers.some((reaper) => flying(reaper.sprite))) sky.add("reaper");
    if (this.stalkerHandler.stalkers.some((stalker) => flying(stalker.sprite))) sky.add("stalkers");
    if (flying(this.frigateHandler.sprite)) sky.add("frigate");
    if (flying(this.raiderHandler.sprite) || flying(this.raiderWing.sprite)) sky.add("raider");
    for (const type of ["raider", "frigate", "stalkers"] as const) if (this.called[type]) sky.add(type);
    return sky;
  }

  /** Whether a thin sky may call for `type` now: the pilot has met it, none is flying, and a heavy has room. */
  private reserveReady(type: ReserveType, elapsed: number) {
    if (this.called[type] || !reserveMet(type, elapsed)) return false;
    // What the pass's own roster sends is on its way too, though it may not have set out yet.
    const sky = new Set([...this.heavySky(elapsed), ...rosterHeavies(this.roster())]);
    if (type === "strikers") return !this.strikerHandler.strikers.some((striker) => striker.sprite.visible);
    if (type === "raider")
      return !this.raiderHandler.sprite.visible && !this.raiderWing.sprite.visible && heavyMayJoin("raider", sky);
    if (type === "frigate") return !this.frigateHandler.encounter && heavyMayJoin("frigate", sky);
    return (
      elapsed >= valleyStart &&
      !this.stalkerHandler.stalkers.some((stalker) => stalker.sprite.visible) &&
      heavyMayJoin("stalkers", sky)
    );
  }

  /** Sends `type` into a thin sky, by the clock its own handler keeps. */
  private callReserve(type: ReserveType) {
    this.called[type] = true;
    if (type === "raider") this.raiderHandler.passBegins();
    if (type === "strikers") this.strikerHandler.passBegins();
    if (type === "stalkers") this.stalkerHandler.passBegins();
  }

  /** Whether the strikers or stalkers setting out now are sent: by the pass's roster, or called into a thin sky. */
  private answers(type: "strikers" | "stalkers") {
    const sent = this.roster()[type] || this.called[type];
    this.called[type] = false;
    return sent;
  }

  /** Flies the raider and, from Arc Reactor on, the second that follows it in from the other side. */
  private stepRaiders(seconds: number, rostered: boolean, elapsed: number, contact: TerrainContact) {
    const lead = this.raiderHandler;
    const wing = this.raiderWing;
    const frame = { roster: rostered || this.called.raider, mirrored: this.mirrored, contact };
    if (lead.step(seconds, frame, this)) {
      this.called.raider = false;
      if (elapsed >= raiderPairStart) this.wingFollows = raiderWingSeconds;
    }
    const follows = this.wingFollows !== undefined && (this.wingFollows -= seconds) <= 0;
    if (follows) {
      this.wingFollows = undefined;
      wing.passBegins();
    }
    wing.step(seconds, { roster: follows, mirrored: !this.mirrored, contact }, this);
  }

  /** Which enemies the current pass may show. The lessons keep the full script. */
  private roster(): Roster {
    if (this.lessonsOn) return fullRoster;
    const pass = Math.floor((routeSeconds - this.untilBoss) / passSeconds);
    // Decided once as the pass begins and kept for all of it: the scouts fly only while their set is rostered.
    if (this.sent?.pass !== pass) {
      // The last pass always flies: its two carriers bring the chips for the Super Warden.
      const last = pass * passSeconds >= lastPassStart;
      this.sent = {
        pass,
        roster: last
          ? passRoster(pass)
          : heldRoster(passRoster(pass), this.crowdSample().ships, this.heavySky(pass * passSeconds)),
      };
    }
    return this.sent.roster;
  }

  /** The handler that owns `actor`. Every actor is an enemy some handler owns. */
  private ownerOf(actor: Phaser.GameObjects.Image) {
    const owner = this.hitOrder.find((handler) => handler.owns(actor));
    if (!owner) throw new Error("No enemy handler owns this actor");
    return owner;
  }

  /** The hit area of `actor`, as its handler reports it. */
  private hitArea(actor: Phaser.GameObjects.Image) {
    return this.ownerOf(actor).hitArea(actor);
  }

  /** The missile lock brackets around `actor`: its handler's own, or the standard ones. */
  private lockBrackets(actor: Phaser.GameObjects.Image) {
    const owner = this.ownerOf(actor);
    return owner.lockBrackets?.(actor) ?? standardLockBrackets(owner.hitArea(actor), actor);
  }

  private halfWidth(actor: Phaser.GameObjects.Image) {
    return this.hitArea(actor).halfWidth;
  }

  private halfHeight(actor: Phaser.GameObjects.Image) {
    return this.hitArea(actor).halfHeight;
  }

  /** Marks where an enemy shot was destroyed: `stopped` when a wall took its momentum. */
  private endEnemyShot({ sprite, vx, vy, missileAge }: EnemyShot, stopped = false) {
    const kind = missileAge === undefined ? "energy" : "enemyMissile";
    addShotEnd(this.shotEnds, kind, sprite, stopped ? 0 : vx, stopped ? 0 : vy);
  }

  private drawShotEnds(seconds: number) {
    this.shotEnds = stepShotEnds(this.shotEnds, seconds);
    this.shotEndInk.clear();
    for (const end of this.shotEnds) drawShotEnd(this.shotEndInk, end);
    // While the shield's safety lasts, a ring holds round the fighter and fades with the time left.
    this.shieldRingSeconds = Math.max(0, this.shieldRingSeconds - seconds);
    if (this.shieldRingSeconds > 0 && survivalRules.shieldSeconds > 0 && this.ship.visible) {
      const left = this.shieldRingSeconds / survivalRules.shieldSeconds;
      this.shotEndInk.lineStyle(shieldRing.width * 2.5, shieldRing.color, 0.25 * left);
      this.shotEndInk.strokeCircle(this.ship.x, this.ship.y, shieldRing.radius);
      this.shotEndInk.lineStyle(shieldRing.width, shieldRing.color, 0.9 * left);
      this.shotEndInk.strokeCircle(this.ship.x, this.ship.y, shieldRing.radius);
    }
  }

  private terrainImpact(from: Point, to: Point, fraction: number) {
    this.burst(from.x + (to.x - from.x) * fraction, from.y + (to.y - from.y) * fraction);
  }

  moveEnemy(actor: Phaser.GameObjects.Image, to: Point, entering: boolean, contact: TerrainContact) {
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
    this.hitOrder.find((handler) => handler.owns(actor))?.hit(actor, damage, this);
  }

  flashHull(actor: Phaser.GameObjects.Image, hull: string) {
    const flash = hull + "-flash";
    const lit = this.flashes.hit(actor) && this.textures.exists(flash);
    actor.setTexture(lit ? flash : hull);
    this.playEnemyHit(hitSizeOf(hull));
  }

  playEnemyHit(size: EnemyHitSize) {
    this.combatAudio.enemyHit(size);
  }

  /** Sets the fighter's weapons for playtesting: cannon and missile levels, and the drones flying. */
  private setLoadout({ cannon, missiles, drones }: Loadout) {
    setWeapons(this.run.fighter, { cannon, missiles });
    this.wing.setCount(drones, this.droneContext);
    this.positionPods();
  }

  private drawExpansionAirframes() {
    const ink = this.enemyArtInk,
      time = this.time.now / 1000;
    ink.clear();
    for (const s of this.strikerHandler.strikers) {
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
          this.flashes.lit(s.sprite),
        );
    }
    for (const s of this.stalkerHandler.stalkers) {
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
          this.flashes.lit(s.sprite),
          alpha,
        );
    }
    for (const reaper of this.reaperHandler.reapers) {
      const r = reaper.sprite;
      r.setAlpha(0);
      if (!r.visible) continue;
      const shown = reaperShown(reaper);
      const lit = this.flashes.lit(r);
      // A hit rings the cloak like glass, so the pilot knows it struck something.
      drawCloak(ink, r.x, r.y, 80, time, (1 - shown) * (reaperRules.shimmer / 100) * (lit ? 3 : 1));
      if (shown <= 0) continue;
      const deploy = reaperBladeDeploy(reaper);
      const angle =
        reaper.attack === 2
          ? reaperBladeAngle(reaper.aim, reaper.attackAge)
          : reaper.attack === 1
            ? reaper.aim
            : undefined;
      drawAirframe(ink, "reaper", r.x, r.y, 80, 0, deploy, reaper.hp / reaperRules.hp, time, lit, shown, angle);
    }
  }

  /** The standing side roofs on screen, where Bastion installations mount. */
  private bastionRoofs(): BastionRoof[] {
    if (this.untilBoss <= 3) return [];
    const elapsed = routeSeconds - this.untilBoss;
    return activeObstacles(elapsed)
      .filter((o) => o.x !== 180 && o.kind === "tower" && this.buildings.standing(o))
      .map((o) => ({ entry: o.entry, x: o.x + this.valleyShift, y: obstacleY(o, elapsed) + o.depth / 2 }));
  }

  /** A shorter cousin of the fighter missile's plume and trail, drawn for every enemy missile in one layer. */
  private drawMissileExhaust(shot: Phaser.GameObjects.Image, ink: Phaser.GameObjects.Graphics, power: number) {
    ink.clear();
    drawFighterPlume(ink, shot, power, missileRules.plumeLength, this.time.now);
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

  private toggleControls() {
    this.controlsOverride = !controlsVisible(Boolean(this.lastPadConnected), this.controlsOverride);
    this.syncControls();
  }

  private syncControls() {
    const visible = controlsVisible(Boolean(this.lastPadConnected), this.controlsOverride);
    document.getElementById("deck")!.classList.toggle("controls-hidden", !visible);
    const button = document.getElementById("controls-toggle")!;
    button.textContent = visible ? "Hide controls" : "Show controls";
    button.setAttribute("aria-pressed", String(visible));
    if (!visible) this.playerInput.clearTouch();
  }

  private bindPointer() {
    const listeners = new AbortController();
    const signal = listeners.signal;
    const input = this.playerInput;
    input.bindKeyboard(window, document, signal);
    input.bindPlayfield(this.game.canvas, signal);
    for (const id of ["steer", "cannon-trigger", "missile-trigger"])
      input.bindDeckButton(document.getElementById(id)!, signal);
    document.getElementById("controls-toggle")!.addEventListener("click", () => this.toggleControls(), { signal });
    document.getElementById("formation-name")!.textContent = formationNames[0];
    bindDeckTap(document.getElementById("formation")!, () => !this.pauseMenu && this.cycleFormation(), signal);
    bindDeckTap(document.getElementById("speed")!, () => !this.pauseMenu && this.cycleGear(), signal);
    const bombButton = document.getElementById("bomb")!;
    bindDeckTap(bombButton, () => !this.paused && this.askForBomb(), signal);
    // A click must not leave the button focused, or Space, meant for the cannon, would spend the next bomb.
    bombButton.addEventListener("mousedown", (event) => event.preventDefault(), { signal });
    const reportBack = document.getElementById("details-back")!;
    reportBack.addEventListener("click", () => this.closeReport(), { signal });
    // The press that opened the report, still held, goes on repeating into the button as it takes focus.
    reportBack.addEventListener("keydown", (event) => event.repeat && event.preventDefault(), { signal });
    this.anyInput.listen(window, signal);
    this.reader.listen(this.game.canvas, signal, () => Boolean(this.tally ?? this.pauseMenu));
    const pauseButton = document.getElementById("pause")!;
    const finger = ({ pointerId }: PointerEvent) => `pointer ${pointerId}`;
    pauseButton.addEventListener("pointerdown", (event) => event.button === 0 && this.pausePress(finger(event)), {
      signal,
    });
    // Heard on the window, since the finger may slide off the button before it lifts.
    window.addEventListener("pointerup", (event) => this.pauseRelease(finger(event)), { signal });
    window.addEventListener("pointercancel", (event) => this.pauseButton.cancel(finger(event)), { signal });
    // A click must not leave the button focused, or Enter and Space would press it and not the menu's rows.
    pauseButton.addEventListener("mousedown", (event) => event.preventDefault(), { signal });
    // A click with no pointer behind it is Enter or Space on the focused button.
    pauseButton.addEventListener(
      "click",
      ({ detail }) => {
        if (detail !== 0) return;
        this.pausePress("click");
        this.pauseRelease("click");
      },
      { signal },
    );
    document.addEventListener("visibilitychange", () => document.hidden && this.autoPause(), { signal });
    bindThreeFingerTap(
      window,
      () => {
        if (controlsVisible(Boolean(this.lastPadConnected), this.controlsOverride)) return;
        this.controlsOverride = true;
        this.syncControls();
      },
      signal,
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      listeners.abort();
      input.clearTouch();
      input.drag = undefined;
      // Nothing hears a key let go on the next screen, so none may stay held.
      input.keysHeld.clear();
    });
  }

  /** `by` names the button, key or finger, since only the one that pressed can let go. */
  private pausePress(by: string) {
    if (this.tally || this.pauseMenu) return;
    if (this.pauseButton.press(by, this.paused)) this.setPaused(true);
  }

  private pauseRelease(by: string) {
    if (this.pauseButton.release(by) && !this.tally) this.setPaused(false);
  }

  private autoPause() {
    if (shouldAutoPause({ paused: this.paused, over: Boolean(this.tally), demo: this.demo })) this.setPaused(true);
  }

  private setPaused(paused: boolean) {
    this.playerInput.clearTouch();
    this.playerInput.drag = undefined;
    this.paused = paused;
    // At once, since a hidden page draws no more frames.
    this.combatAudio.quietMusic(paused);
    this.pausedSeconds = 0;
    this.labelPauseButton();
    this.pauseInk?.destroy();
    this.pauseInk = paused ? this.add.graphics().setDepth(tallyInk.depth) : undefined;
    if (paused) {
      this.tweens.pauseAll();
      return;
    }
    this.pauseMenu = undefined;
    // A button that was down in the menu must be let go before it does anything in the flight.
    this.formationHeld = this.gearHeld = this.bombHeld = true;
    this.tweens.resumeAll();
  }

  private labelPauseButton() {
    document.getElementById("pause")!.textContent = this.paused ? "Resume" : "Pause";
  }

  /** The word PAUSED, then a clear view of the frozen flight; or the menu, once the button has been held for it. */
  private stepPause(pad: Gamepad | null | undefined, seconds: number) {
    if (this.pauseButton.step(seconds) && this.paused) {
      // In tune mode the panel's values are in use, and the options would overrule them.
      this.pauseMenu = new PauseMenu({ options: !tuneMode, quit: opened === "title" });
      this.reader.open();
    }
    const { pauseInk: ink, pauseMenu: menu } = this;
    if (!ink) return;
    ink.clear();
    if (!menu) {
      this.pausedSeconds += seconds;
      const opacity = pausedNotice(this.pausedSeconds);
      const hand = pad ? "pad" : this.playerInput.keyboardUsed ? "keys" : "touch";
      if (opacity) drawStrokes(ink, [], pausedTexts(opacity, hand, buildName));
      return;
    }
    const step = menu.step(this.reader.read(pad, seconds));
    if (step === "moved") this.reader.open();
    if (step === "resume") this.setPaused(false);
    if (step === "quit") this.leaveToTitle();
    if (step === "resume" || step === "quit") return;
    this.shadePlayfield(ink);
    const { strokes, texts } = menu.picture(pad?.id, this.reader.lastHand);
    drawStrokes(ink, strokes, texts);
  }

  /** Darkens the flight under a menu, below the arcade display's band. */
  private shadePlayfield(ink: Phaser.GameObjects.Graphics) {
    ink.fillStyle(tallyInk.shade, tallyInk.shadeAlpha);
    ink.fillRect(0, arcadeDisplay.band.height, playfieldWidth, playfieldHeight);
  }

  private updateMissileLock(seconds: number) {
    this.missileLocks = this.missileLocks.filter((lock) => this.isLockable(lock));
    if (!this.run.fighter.missileLevel) {
      this.missileLocks = [];
      this.radarSeconds = 0;
      return;
    }
    const rules = radarForLevel(this.run.fighter.missileLevel);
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
    return this.actors.includes(actor) && inPlayfield(actor) && !this.isHidden(actor);
  }

  /** Whether an enemy is cloaked, so that neither missiles nor drones can aim at it. */
  private isHidden(actor: Phaser.GameObjects.Image) {
    return this.hitOrder.find((handler) => handler.owns(actor))?.hidden?.(actor) ?? false;
  }

  invalidateTarget(actor: Phaser.GameObjects.Image) {
    this.missileLocks = this.missileLocks.filter((lock) => lock !== actor);
    for (const missile of this.missiles.values()) if (missile.target === actor) missile.target = undefined;
    this.wing.forget(actor);
    this.lockColors.delete(actor);
  }

  private signalLock() {
    if (!this.lockCuePlayed) this.combatAudio.cue("lock");
    this.lockCuePlayed = true;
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
    if (this.run.fighter.missileLevel && !this.shipAway)
      drawRadar(
        this.lockOverlay,
        radarNose(this.ship),
        radarForLevel(this.run.fighter.missileLevel),
        this.radarSeconds,
      );
    if (this.strip.name === "Defensive" && this.wing.drones.some((drone) => drone.visible))
      drawGuardMarks(this.lockOverlay, this.ship, this.wing.locks);
    this.lockOverlay.lineStyle(1, 0xdf9eff, 0.95);
    for (const target of this.wing.locks.values()) {
      if (!target.visible || target.active === false) continue;
      const radius = this.strip.name === "Defensive" ? 6 : this.halfWidth(target) + 3;
      this.lockOverlay.strokeEllipse(target.x, target.y, radius * 2, Math.min(28, radius * 2));
    }
    const active = new Set<Phaser.GameObjects.Image>();
    const nose = radarNose(this.ship);
    for (const lock of this.missileLocks) {
      if (!this.isLockable(lock)) continue;
      active.add(lock);
      drawLockLine(this.lockOverlay, nose, lock, this.lockColor(lock));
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
      const { halfWidth, halfHeight } = this.lockBrackets(target);
      drawLockBrackets(this.lockOverlay, target, halfWidth, halfHeight, color);
    }
  }

  private positionPods() {
    this.pods.forEach((pod, index) => {
      const place = cannonPod(this.ship, index === 0 ? 1 : -1);
      pod.setVisible(!this.shipAway && this.run.fighter.cannonLevel >= index + 2);
      pod.setPosition(place.x, place.y);
    });
  }

  /** Damages a tower or hangar; at 0 HP it collapses, taking its roof guns down with it. */
  private damageBuilding(obstacle: Obstacle, damage: number, time: number) {
    if (!this.buildings.damage(obstacle, damage, time)) return;
    for (const gun of this.bastionHandler.bastions.get(obstacle.entry)?.guns ?? []) {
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
    const { ms, reach } = fallShakes[obstacle.kind === "tower" ? "tower" : "hangar"];
    this.cameras.main.shake(ms, shakeIntensity(reach, this.cameras.main.zoom));
  }

  /** The first chip's sprite, under the name trace tools from before several could fall look for. */
  get chip() {
    return this.chips[0];
  }

  private fallingChips() {
    return this.chips.filter((chip) => chip.visible);
  }

  /** The falling chip nearest the bottom of the screen, the next to be lost. */
  private lowestChip(): Phaser.GameObjects.Image | undefined {
    return this.fallingChips().reduce<Phaser.GameObjects.Image | undefined>(
      (lowest, chip) => (lowest && lowest.y >= chip.y ? lowest : chip),
      undefined,
    );
  }

  dropChip(x: number, y: number) {
    const spare = this.chips.find((chip) => !chip.visible);
    const chip = spare ?? this.lowestChip()!;
    const kindOf = (falling: Phaser.GameObjects.Image) => chipKindOf(falling.texture.key)!;
    this.run.carrierDrops++;
    const bombFalling = this.fallingChips().some((other) => kindOf(other) === "bomb");
    if (dropsBomb(this.run.carrierDrops, this.run.bombs, bombFalling)) {
      this.placeChip(chip, "bomb", chipDrop(x, y));
      return;
    }
    const drop = nextChip(
      this.dropIndex,
      {
        cannonLevel: this.run.fighter.cannonLevel,
        missileLevel: this.run.fighter.missileLevel,
        drones: this.wing.drones.length,
        reserves: this.wing.reserves,
      },
      this.fallingChips()
        .filter((other) => other !== chip)
        .map(kindOf),
      spare ? undefined : kindOf(chip),
    );
    this.dropIndex = drop.nextIndex;
    this.placeChip(chip, drop.kind, chipDrop(x, y));
  }

  private placeChip(chip: Phaser.GameObjects.Image, kind: ChipKind, { x, y, ...motion }: Point & ChipMotion) {
    chip.setTexture(chipTexture(kind)).setPosition(x, y).setVisible(true);
    this.chipMotions[this.chips.indexOf(chip)] = motion;
  }

  /** Throws a chip of each of `kinds` up from a wreck at (`x`, `y`). The carriers' cycle is left where it was. */
  private throwChips(x: number, y: number, kinds: readonly ChipKind[]) {
    throwSlots(this.chips, kinds.length).forEach((slot, index) =>
      this.placeChip(this.chips[slot], kinds[index], throwChip(index, kinds.length, x, y)),
    );
  }

  /** Gives the fighter what a collected chip of `kind` is worth. */
  private applyChip(kind: ChipKind) {
    const { fighter } = this.run;
    const levels = {
      cannon: fighter.cannonLevel,
      missiles: fighter.missileLevel,
      drones: this.wing.drones.length,
      reserves: this.wing.reserves,
    };
    const effect = chipEffect(kind, levels);
    switch (effect) {
      case "bomb":
        this.run.bombs = Math.min(bombRules.most, this.run.bombs + 1);
        break;
      case "reserve":
        this.wing.reserves++;
        break;
      case "bonus": {
        const points = surplusBonus(this.run);
        this.addScore(points);
        this.flightNotice = { text: displayNotices.bonus(points), seconds: flightNoticeSeconds };
        break;
      }
      case "cannon":
      case "missile":
        raiseWeapon(fighter, effect);
        break;
      case "drone":
        this.wing.deploy(this.droneContext);
        break;
    }
  }

  cue(kind: Cue) {
    this.combatAudio.cue(kind);
  }

  /** Destroys every enemy shot and missile in flight, each with its ending, and the rest of a curtain still launching. */
  private clearEnemyFire() {
    this.curtainGates.cancel();
    this.cruiseHandler.clear(this);
    for (const shot of this.enemyShots) {
      this.endEnemyShot(shot);
      shot.sprite.destroy();
    }
    this.enemyMissileInk.clear();
    this.enemyShots = [];
  }

  /** Removes every enemy shot and missile and stops the flight: nothing is left to fight. */
  private clearField() {
    this.finishRespawn();
    this.endBomb();
    this.drawBomb();
    this.clearEnemyFire();
    // Nothing steps once the field is cleared, so a carrier still crossing would hang there.
    if (this.lastCarriersOut) this.recallLastCarriers();
    this.cleared = true;
    this.enemyArtInk.clear();
  }

  after(ms: number, then: () => void) {
    this.time.delayedCall(ms, then);
  }

  addActor(actor: Phaser.GameObjects.Image) {
    this.actors.push(actor);
  }

  removeActors(sprites: readonly Phaser.GameObjects.Image[]) {
    this.actors = this.actors.filter((a) => !sprites.includes(a));
  }

  groundShadow(x: number, y: number, width: number, height: number) {
    this.stageInk.fillStyle(0x000000, 0.25).fillEllipse(x, y, width, height);
  }

  fighterStruck(source: "blade" | "beam") {
    this.strikeFighter(source);
  }

  /**
   * Every hit on the fighter comes through here. src/survival.ts decides what it costs: nothing while
   * the fighter is safe; a banked reserve drone, whose shield clears the enemy's fire; or a life, with
   * a level of each weapon and the ship itself. The counts, the burst and the cue follow from that.
   */
  private strikeFighter(source: HitSource) {
    const result = takeHit(this.run, this.wing, {
      invulnerable: this.invulnerable,
      demo: this.lessonsOn,
      scripted: Boolean(this.arrival),
      // Nothing more can happen to a fighter whose run is over, either way.
      lost: this.lost || this.cleared,
    });
    if (result.kind === "none") return;
    this.stats.hitsTaken++;
    this.stats.hitsByDistrict[this.stageTitle] = (this.stats.hitsByDistrict[this.stageTitle] ?? 0) + 1;
    if (source === "terrain") this.stats.terrainHits++;
    // Scores nothing: addScore also settles whether this flight's score still counts.
    this.addScore(0);
    if (result.kind === "shield") {
      this.clearEnemyFire();
      addShotEnd(this.shotEnds, "shield", this.ship);
      this.combatAudio.cue("shield");
      this.cameras.main.flash(shieldFlash.ms, shieldFlash.red, shieldFlash.green, shieldFlash.blue);
      this.shieldRingSeconds = survivalRules.shieldSeconds;
      this.hitNotice = { text: displayNotices.shield, seconds: hitNoticeSeconds };
      return;
    }
    this.burst(this.ship.x, this.ship.y);
    if (result.kind === "life") {
      phosphorBlast(this, this.ship.x, this.ship.y, "patrol");
      this.scatter(this.ship.x, this.ship.y, "carrier");
      this.cameras.main.shake(lifeLostShake.ms, shakeIntensity(lifeLostShake.reach, this.cameras.main.zoom));
      this.cameras.main.flash(lifeLostFlashMs, 255, 255, 255);
      this.combatAudio.cue("playerDown");
      if (result.last) {
        this.hitNotice = { text: displayNotices.gameOver, seconds: survivalRules.endSeconds.lost };
        this.endRun("lost");
        return;
      }
      this.hitNotice = { text: displayNotices.lifeLost, seconds: hitNoticeSeconds };
      // Before the hidden ship is moved to where the next one arrives.
      this.throwChips(this.ship.x, this.ship.y, wreckChips(result.lost));
      this.beginRespawn();
      return;
    }
    // Several shots can land in one step; updateEnemyShots plays their cue once, after the last.
    if (source === "shot") this.shotCueDue = true;
    else this.combatAudio.cue("playerHit");
  }

  clearFlash(actor: Phaser.GameObjects.Image) {
    this.flashes.clear(actor);
  }

  enemyShot(x: number, y: number, vx: number, vy: number) {
    const share = survivalRules.shotSpeedShare;
    const sprite = beam(this, x, y, "incoming").setDepth(enemyFireDepth);
    this.enemyShots.push({ sprite, vx: vx * share, vy: vy * share });
  }

  enemyMissile(x: number, y: number, vx: number, vy: number, rotation: number) {
    const sprite = beam(this, x, y, "enemy-missile").setRotation(rotation).setDepth(enemyFireDepth);
    const share = survivalRules.shotSpeedShare;
    this.enemyShots.push({ sprite, vx: vx * share, vy: vy * share, missileAge: 0 });
  }

  cruiseMissile(x: number, y: number, vx: number, vy: number, course: CruiseCourse = {}) {
    // Nose first along its heading: the texture is drawn nose up.
    const sprite = beam(this, x, y, cruiseHull)
      .setRotation(Math.atan2(vy, vx) + Math.PI / 2)
      .setDepth(course.silo ? climbDepth : cruiseDepth);
    const share = survivalRules.shotSpeedShare;
    this.cruiseHandler.launch(sprite, vx * share, vy * share, this, course, cruiseDepth);
  }

  private isLastCarrier(actor: Phaser.GameObjects.Image) {
    return this.lastCarriersOut && (actor === this.carrierHandler.sprite || actor === this.lastCarrierHandler.sprite);
  }

  /**
   * The two carriers that set out right before the Super Warden, one from each side (Edward,
   * 2026-12-27). They keep their own clock, so they fly on across while everything else retreats
   * and through the Super Warden's arrival, and are gone once they have crossed.
   */
  private stepLastCarriers(previousElapsed: number, elapsed: number, contact: TerrainContact) {
    const setOut = lastPassStart + lastCarriers.delay;
    // A flight that starts at the Super Warden never saw them set out.
    if (elapsed < setOut || this.startTime > setOut || !this.roster().carrier) return;
    const newWave = previousElapsed < setOut;
    if (newWave) this.lastCarriersOut = true;
    if (!this.lastCarriersOut) return;
    const waveTime = elapsed - setOut;
    if (waveTime > lastCarriers.seconds) {
      this.recallLastCarriers();
      return;
    }
    [this.carrierHandler, this.lastCarrierHandler].forEach((handler, index) =>
      handler.step({ newWave, waveTime, roster: true, mirrored: index === 1, contact }, this),
    );
  }

  /** Takes the two last carriers off the field. */
  private recallLastCarriers() {
    this.lastCarriersOut = false;
    for (const { sprite } of [this.carrierHandler, this.lastCarrierHandler]) {
      sprite.setVisible(false);
      this.invalidateTarget(sprite);
    }
  }

  clearSky() {
    for (const actor of new Set([...this.actors, ...this.stalkerHandler.stalkers.map((s) => s.sprite)])) {
      // The two last carriers are still crossing with their chips as the Super Warden arrives.
      if (actor === this.bossHandler.sprite || (actor.visible && this.isLastCarrier(actor))) continue;
      // What is still on the ground scrolls away with it, and can be shot until it has.
      if (this.groundHandler.owns(actor)) continue;
      actor.setVisible(false);
      this.invalidateTarget(actor);
    }
    this.retreatOrigins.clear();
  }

  fearPush(point: Point) {
    return fearPush(point, this.wardenFear);
  }

  holdsFire(point: Point) {
    return holdsFire(point, this.wardenFear);
  }

  playIncoming() {
    this.combatAudio.projectile("incoming");
  }

  countWarden() {
    this.stats.wardens++;
  }

  recordKill(kind: string) {
    this.stats.kills++;
    this.stats.killsByClass[kind] = (this.stats.killsByClass[kind] ?? 0) + 1;
  }

  blast(x: number, y: number, kind: BlastClass) {
    phosphorBlast(this, x, y, kind);
  }

  explode(x: number, y: number, hull: Hull, kind: BlastClass = hull) {
    phosphorBlast(this, x, y, kind);
    this.recordKill(kind);
    // A Warden breaks into a raider's pieces but goes up like the big ship it is.
    this.combatAudio.explosion(hull, kind === "patrol" ? "large" : undefined);
    this.burst(x, y);
    this.scatter(x, y, hull);
  }

  /** The pieces a destroyed ship throws off, by `hull`'s size, with no sound and no kill counted. */
  private scatter(x: number, y: number, hull: Hull) {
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

  burst(x: number, y: number) {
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
    this.enemyMissileInk.clear();
    for (const missile of this.cruiseHandler.missiles) {
      const { vx, vy, age, size } = cruiseExhaust(missile);
      if (missile.sprite.visible)
        drawEnemyPlume(this.enemyMissileInk, missile.sprite, vx, vy, age, this.time.now, size);
    }
    for (let i = this.enemyShots.length - 1; i >= 0; i--) {
      const shot = this.enemyShots[i];
      const { sprite, vx, vy } = shot;
      const from = { x: sprite.x, y: sprite.y };
      flyShot(sprite, vx, vy, seconds);
      if (shot.missileAge !== undefined) {
        shot.missileAge += seconds;
        drawEnemyPlume(this.enemyMissileInk, sprite, vx, vy, shot.missileAge, this.time.now);
      }
      const wall = contact(from, sprite, 2);
      if (wall !== undefined) {
        this.terrainImpact(from, sprite, wall);
        this.endEnemyShot(shot, true);
        sprite.destroy();
        this.enemyShots.splice(i, 1);
        continue;
      }
      const intercept = catchingDrone(this.wing.drones, sprite, droneCatchRadius(this.strip.name));
      if (intercept >= 0) {
        this.wing.damage(intercept, this.droneContext);
        this.endEnemyShot(shot);
        sprite.destroy();
        this.enemyShots.splice(i, 1);
        continue;
      }
      // With no fighter there, a shot flies on.
      const hit = !this.shipAway && shotHitsFighter(from, sprite, this.ship, fighterRules.shotRadius);
      if (hit) {
        this.strikeFighter("shot");
        // The shield has just destroyed every shot, this one included.
        if (!this.enemyShots.includes(shot)) break;
        this.endEnemyShot(shot);
      }
      if (hit || shotOffscreen(sprite)) {
        sprite.destroy();
        this.enemyShots.splice(i, 1);
      }
    }
    if (this.shotCueDue) this.combatAudio.cue("playerHit");
    this.shotCueDue = false;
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
      fighter: (values) => {
        applyFighterValues(values);
        // Redrawn here so a new hit radius also shows while the flight is paused.
        redrawHitAreas?.();
      },
      survival: applySurvivalValues,
      sound: applySoundValues,
      pacing: applyPacingValues,
      weapons: applyWeaponValues,
    })
  : undefined;
if (!tunePanel) mountTuneLink();
mountFullScreen();
const flightBox = document.querySelector("#flight")!.getBoundingClientRect();
// Chosen once at load; rotating the iPad rescales the canvas with CSS like before.
const canvasScale = renderScale({
  cssWidth: flightBox.width,
  cssHeight: flightBox.height,
  devicePixelRatio: window.devicePixelRatio,
  override: new URLSearchParams(location.search).get("res"),
});
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "flight",
  width: playfieldWidth * canvasScale,
  height: playfieldHeight * canvasScale,
  backgroundColor: "#000000",
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  // Phaser starts the first scene. The trace, density and smoke tools open playtest links and the demo, and find
  // the flight as the first scene, so it stays first on those addresses.
  scene: opened === "title" ? [TitleScene, FlightScene] : [FlightScene, TitleScene],
});
// The flight area changes size without the window resizing when the deck is hidden or shown, so the
// playfield refits as soon as its box changes rather than at Phaser's next periodic check.
new ResizeObserver(() => game.scale.refresh()).observe(document.querySelector("#flight")!);
