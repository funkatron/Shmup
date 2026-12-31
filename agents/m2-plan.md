# M2: survival and the core loop

**Status: closed by Edward on 2026-12-31** ("Yes, and keep the numbers"); see the log. Still open, neither blocking: piece 4b's Select report from the Lite 2, and proposal P13.

Written 2026-12-26, for `main` at `e4ae1c9`. Pieces 0 to 3, 2b and 2c are built, and the reserve cap from piece 4.

**Changed 2026-12-27** for Edward's newest requests: pieces 2b (the ship is destroyed), 2c (chips from the wreck), 4b (measure Select) and 4c (the super bomb) are new, piece 9 moves up, and piece 6 follows from 2b. Edward approved 2b and 2c the same evening.

M2 is the milestone in section 6 of [game-review-2026-12-25.md](game-review-2026-12-25.md). M1 ([m1-groundwork-plan.md](m1-groundwork-plan.md)) built its footings: one entry point for a hit on the fighter, a run that outlives the scene's fields, pickups in their own module, an action map, one save module, and a fixed 1/60 s step.

## Goal

A hit costs something, a run can be lost, and a lost run can be restarted from the controller. Edward plays it on the iPad and says whether a hit now matters.

## Out of scope

- A title, stage card, tally screen, pause menu, and the options screen that sets the number of continues (M3).
- Re-authoring waves, enemy durability, kill scores, the Super Warden's length (M4). M2 gives survival its own few sliders so the game is playable now; the full re-tune happens once, in M4.
- Splitting Glass Meridian into two stages (M4 and M5).
- New enemies, new art for the fighter, music.
- Line art for the lives beyond one new glyph. Shell polish is M3's.

## What Edward has decided

| Subject | Decision | When |
|---|---|---|
| Damage model | Three lives. One hit costs a life, with about 2.5 s of safety and partial power loss. The instant respawn chosen then is replaced by the next row. | 2026-12-25 |
| Losing a life | The ship explodes. It is gone 0.5 s, then a new fighter flies up for 0.7 s below the wreck, then he steers. The safe time starts when he has control. | 2026-12-27 |
| Chips from the wreck | "Lose 2, throw 3": a cannon and a missile level are lost, drones stay, and the third chip is a bonus drone chip. Thrown forward, then drifting down. | 2026-12-27 |
| Super bomb | A button, beside the automatic shield. On A, with speed moved to Select. Collected as chips, starting with one. Heavy damage ahead, half the width of the screen. Very intense to look at, and as intense to hear. | 2026-12-27 |
| Super bomb, details | About 15% of the Super Warden. The fighter is safe while it burns. At most 3 held, every fourth carrier chip, kept when a ship is lost. The lightning drifts smoothly. | 2026-12-28 |
| Drones | Armour in every formation, shown as pips. | 2026-12-25 |
| Hit radius | 16 px. | 2026-12-25 |
| Speed | Three gears: 170, 210, 280 px/s. Not hold to slow. On A until piece 4c, then on Select. | 2026-12-26, 2026-12-27 |
| Drone beams | Destroy enemy fire only in Defensive. | 2026-12-25 |
| Power lost with a life | Cannon and missiles each drop one level. Drones stay. | 2026-12-26 |
| Enemy hulls | Touching the core of any enemy costs a life. Small enemies are destroyed by it. Scripted fly-ins are exempt. | 2026-12-26 |
| Panic move | Automatic shield, no button: a hit while a reserve drone is banked spends the reserve instead of a life, and the blast clears enemy shots. | 2026-12-26 |
| Reserve drones | At most 5 banked. | 2026-12-26 |
| Terrain | A terrain hit costs a life like any other hit. The 250-point penalty goes. | 2026-12-26 |
| Continues | A lost run can be continued. Unlimited by default; an options screen will let that be changed. | 2026-12-26 |
| Extra lives | At 30,000 points, then every 50,000. | 2026-12-26 |

## Proposals in this plan (the agent's, for Edward to change)

Each is a number or a small rule the plan needs. They are marked *proposal* where they are used.

| # | Proposal |
|---|---|
| P1 | Confirmed by Edward; see above. |
| P2 | The shield gives 1 s of safety after it fires. It costs no weapon power. |
| P3 | A hit in tune mode with **Invulnerable** on, in the demo, in the arrival and in the valley fly-in costs nothing, as today. |
| P4 | Lives show as small fighter marks at the top right, where **HITS** is now. **HITS** stays only on flights where hits cost nothing. |
| P5 | As built (piece 3): one pip for each flying drone, drawn by its health (crossed 3, barred 2, hollow 1), after the letter D in place of the count; reserves stay as **+n**. Three pips each ran 9 px under the formation strip. |
| P6 | Once five reserves are banked, a chip that would bank another pays a bonus: 500, then 1,000, rising by 500 to 5,000. Losing a life starts it again at 500. |
| P7 | Hull contact deals 12 damage to the enemy. That destroys a scout, striker, raider, stalker or carrier, and dents a frigate, Reaper or Warden. Ground guns have no contact. The contact area is the middle 60% of the enemy's hit area. |
| P8 | When the last life is lost the fighter explodes, the enemies fly on for 2.5 s, and the panel reads **GAME OVER** with the debrief. It offers **Continue** (first, and what B or Start chooses) and **Start over**. |
| P8a | Confirmed by Edward, 2026-12-28 ("Weapons and drones"). A continue restarts at the start of the district where the run ended (the Super Warden counts as its own), with three lives, the weapons and drones the run had when it was lost, and the score back to 0. A continued run does not set the high score. The debrief shows how many continues were used. |
| P8b | Until M3's options screen exists, the number of continues is a **Continues** slider in the Tune panel's Survival section: 0 to 9, or unlimited (the default). |
| P9 | Extra lives stop at five lives. A cleared flight adds 5,000 for each life left. The scores (Edward's, above) are checked against his first full run. |
| P10 | The Super Warden's fan always sends one shot at the fighter, and the Super Warden takes no damage for the 1.8 s it drops in (defect 5). |
| P11 | A district's second patrol Warden is still skipped if the first is flying. Left for M4's re-authoring. |
| P12 | One-finger play gets no new control. The shield needs none, and speed stays on the touch deck. Piece 4c adds a Bomb button there, in A's place. |
| P13 | A wreck throws a chip only for a level that was lost, plus the drone chip. At cannon 1 and missiles 0 that is the drone chip alone. |
| P14 | The super bomb's numbers. Edward settled the supply, the Super Warden's share and the safe time on 2026-12-28; see above. Still the agent's: 75 damage to other enemies, and no damage to buildings. See piece 4c. |
| P15 | How the bomb looks and sounds: one white flash, a white-hot column with lightning edges, an 18 px shake, and a 2.2 s blast that everything else ducks under. Edward saw it on 2026-12-28 and changed only the lightning, to a smooth drift. See piece 4c. |

## Ground rules for every piece

1. One piece is one PR. `npm run format:check`, `lint`, `typecheck`, `test`, the build and `npm run smoke` pass.
2. **Traces.** The 15 traces and the combat summary fly with hits costing nothing from piece 2 on (rule in piece 2), so they keep covering the whole route at fixed weapon levels. A piece that says "traces identical" is compared with `npm run trace -- compare` against a clean worktree of `main`. A piece that changes play shows each difference and its cause in the log.
3. Anything drawn or decided in `update()` is outside the traces. Check it in the running scene (headless Chromium, the page's own `update()`), and report it apart from anything Edward played.
4. Significant pieces (2, 2b, 2c, 4c, 5, 6, 7) get an independent review agent before merging. Merge when CI is green; confirm the deployed commit.
5. Each piece ends with a clickable playtest link and a multiple-choice question. Edward's notes take priority over the next piece.
6. Strings stay together per module. No sentence is built by joining pieces.

## Order

Built in this order from top to bottom. The numbers are names, not the order.

| Piece | What | Changes play | Size |
|---|---|---|---|
| 0 | Hits by district in the debrief | No | S |
| 1 | `src/survival.ts`: the rules, as pure functions | No | M |
| 2 | Hits cost: lives, safe time, power loss, the shield | Yes | L |
| 3 | The display: lives, drone pips, reserves | No | M |
| 2b | The ship is destroyed and a new fighter flies up | Yes | M |
| 2c | Chips thrown from the wreck | Yes | M |
| 4b | Built; **waiting for Edward's reports.** Measure Select on both controllers | No | S |
| 4 | Built. The surplus-chip bonus | Yes | S |
| 9 | Built. Remove the hold-to-slow trial | No | S |
| 4c | Built. The super bomb | Yes | L |
| 5 | Built. Hull contact | Yes | M |
| 6 | Built. Game over, restart, and the end-of-run clock (defect 3) | Yes | M |
| 7 | Built. Extra lives and the clear bonus | Yes | S |
| 8 | Built. Super Warden: fan and entry (defect 5) | Yes | S |
| 10 | Built; **waiting for Edward's ears.** Sound levels | Yes | S |
| 11 | Done, 2026-12-31. Tuning pass with Edward, and the touch check | Yes | M |

---

### Piece 0. Hits by district in the debrief

**Why first.** Nobody knows how many hits Edward takes. The scripted fighter takes 18 in the Switchyard and 41 in Crown Gate (log, PR #158), which would end a three-life run in seconds, but it does not look at the shots. One full flight by Edward on the build as it is gives the number every later slider is set against.

**Change.**
- `src/run-state.ts`: `newFlightStats()` gains `hitsByDistrict: {} as Record<string, number>`.
- `src/main.ts`, `strikeFighter(source)`: after `this.stats.hitsTaken++`, add one to `this.stats.hitsByDistrict[this.stageTitle]`. `this.stageTitle` is the district name on the display.
- `src/handlers/boss-handler.ts`: `FlightTally` gains `hitsByDistrict`. `debriefText` gains `hitsBy: "HITS BY DISTRICT"`. `debriefReport` adds that heading and one line per district in route order (`districtStarts` from `src/meridian.ts`, then the Super Warden's title), each `name.padEnd(14) + count`, leaving out districts with no entry.

**Data flow.** A hit, `strikeFighter`, `stats.hitsByDistrict`, `debriefReport`, the `<pre>` in `#result`.

**Saved keys.** None.

**Tests.** `src/handlers/boss-handler.test.ts`: a tally with hits in two districts lists those two in route order and not the others. `src/run-state.test.ts`: a new run has an empty record.

**Done when.** Traces identical. A headless flight of the boss link with two forced `strikeFighter("shot")` calls shows the lines in the debrief.

**Edward's check.** One full flight from [the start](https://funkatron.github.io/Shmup/), flown as he normally would. He reads the hits by district from the debrief, or sends a screenshot. The log records them.

---

### Piece 1. `src/survival.ts`: the rules, as pure functions

Nothing calls it yet, so play does not change.

**New file `src/survival.ts`.**

```ts
export const survivalRules = {
  lives: 3,
  maxLives: 5,
  /** Seconds of safety after a life is lost, and after the shield fires. */
  safeSeconds: 2.5,
  shieldSeconds: 1,
  /** Weapon levels lost with a life, from cannon and from missiles. */
  powerLoss: 1,
  reserveCap: 5,
  contactDamage: 12,
  contactCore: 0.6,
  extendAt: 30000,
  extendEvery: 50000,
  lifeBonus: 5000,
  surplusBonus: { first: 500, step: 500, most: 5000 },
  /** Enemy shots and missiles fly at this share of their own speed. A tuning aid until M4. */
  shotSpeedShare: 1,
};
export type SurvivalRules = typeof survivalRules;

export type HitSource = "shot" | "terrain" | "blade" | "beam" | "hull"; // moves here from fighter-state.ts
/** What makes a hit cost nothing. */
export type HitFlags = { invulnerable: boolean; demo: boolean; scripted: boolean; lost: boolean };
export type HitResult =
  | { kind: "none" }      // the fighter is safe, or the run is already lost: no count, no burst
  | { kind: "free" }      // counted and shown, costs nothing
  | { kind: "shield" }    // a reserve was spent
  | { kind: "life"; last: boolean };

/** Decides one hit and applies it to `run` and `wing`. */
export function takeHit(run: RunState, wing: { reserves: number }, flags: HitFlags, rules = survivalRules): HitResult;
/** Counts the safe time down. */
export function stepSafety(fighter: FighterState, seconds: number): void;
export const isSafe = (fighter: FighterState) => fighter.safeSeconds > 0;
/** The bonus for a chip that cannot bank a reserve, and the count it leaves on the run. */
export function surplusBonus(run: RunState, rules = survivalRules): number;
/** Lives won by reaching `run.score`; moves `run.nextExtend` on. */
export function extendsWon(run: RunState, rules = survivalRules): number;
```

`takeHit`, in this order:
1. `flags.lost` or `isSafe(run.fighter)`: `{ kind: "none" }`.
2. `flags.invulnerable`, `flags.demo` or `flags.scripted`: `{ kind: "free" }`.
3. `wing.reserves > 0`: `wing.reserves--`; `run.fighter.safeSeconds = rules.shieldSeconds`; `{ kind: "shield" }`.
4. Otherwise: `run.lives--`; `cannonLevel = max(1, cannonLevel - powerLoss)`; `missileLevel = max(0, missileLevel - powerLoss)`; `run.surplusChips = 0`; `safeSeconds = rules.safeSeconds`; `{ kind: "life", last: run.lives === 0 }`.

**Changed files.**
- `src/fighter-state.ts`: `FighterState` gains `safeSeconds: number` (0 in `newFighter`). `HitSource` is re-exported from `survival.ts`. `hitOutcome` stays until piece 2 removes it.
- `src/run-state.ts`: `RunState` gains `lives: number` (`survivalRules.lives`), `nextExtend: number` (`survivalRules.extendAt`) and `surplusChips: number` (0).

**Saved keys.** None.

**Tests, `src/survival.test.ts`.**
- A hit with no reserve takes a life, one level from each weapon, and starts 2.5 s of safety.
- Cannon never drops below 1; missiles never below 0.
- A hit while safe returns `none` and changes nothing; `stepSafety` reaches 0 and not below.
- A hit with a reserve spends it, keeps the life and the weapons, and gives 1 s of safety.
- Each of the three flags gives `free` and changes nothing; `lost` gives `none`.
- The third life lost reports `last: true`.
- `surplusBonus` pays 500, 1,000, up to 5,000 and stays there; a life lost starts it again.
- `extendsWon`: none at 29,999; one at 30,000 with `nextExtend` 80,000; a jump from 0 to 130,000 wins three from one life and two from three lives (the fifth life is the most); `nextExtend` moves on either way.

**Done when.** Traces identical; `grep -rn "survival" src/main.ts` prints nothing.

---

### Piece 2. Hits cost: lives, safe time, power loss, the shield

**Today.** `strikeFighter(source)` (`src/main.ts`, near line 1729) counts the hit, takes 250 points for terrain, bursts and plays `playerHit`. Its callers: enemy shots (`updateEnemyShots`), terrain (near line 970), and `fighterStruck("blade" | "beam")` from the Reaper and the Super Warden.

**Change, `src/main.ts`.**
- `strikeFighter(source)`:
  1. `const result = takeHit(this.run, this.wing, { invulnerable: this.invulnerable, demo: this.demo, scripted: Boolean(this.arrival || this.valleyFlyIn), lost: this.lost })`.
  2. `none`: return, with no count and no burst.
  3. Otherwise count as today (`hitsTaken`, `hitsByDistrict`, and `terrainHits` for terrain), then `this.addScore(0)` so the flight's counting is settled.
  4. `free`: the burst and cue of today.
  5. `shield`: `this.clearEnemyFire()`; start the pulse (below); `this.combatAudio.cue("shield")`.
  6. `life`: `this.burst` at the fighter, `this.explode(x, y, "carrier")` for the larger burst, a camera shake (`this.cameras.main.shake(260, shakeIntensity(0.0175, zoom))`; the reach is a share of the playfield's width, about 6 px, not pixels, as `src/camera-shake.ts` is used for falling towers), `this.combatAudio.cue("playerDown")`, `this.positionPods()` for the lost cannon level. If `last`, piece 6's `endRun("lost")`; until piece 6 exists, set `this.run.lives = 1` again so the flight goes on.
- `private lost = false`, reset in `create()`. It is always false until piece 6.
- Terrain: the valley's walls push the fighter out as they do now, and the safe time covers the push, so one scrape is one life.
- `clearEnemyFire()`: the loop now at the top of `clearField()` (each shot through `endEnemyShot`, its sprite destroyed, the missile ink cleared, `this.enemyShots = []`). `clearField()` calls it.
- In `advance()`, beside the other timers: `stepSafety(this.run.fighter, seconds)`.
- The blink. In `update()` the fighter's alpha is set by `this.ship.setAlpha(1 - modelBlend)`. Multiply it by `safeBlink(this.run.fighter.safeSeconds)`: 1 when not safe, otherwise 0.35 or 1 on alternate 1/12 s (`Math.floor(safeSeconds * 12) % 2`). `safeBlink` is exported from `survival.ts` and tested. The cannon pods take the same alpha.
- The pulse. `src/shot-end.ts` gains a kind `"shield"`: 0.5 s, growing to a 150 px radius, drawn as the energy sphere's rings without its fill. `addShotEnd(this.shotEnds, "shield", this.ship)`.
- The 250-point terrain penalty goes (*P1*): delete `terrainHitCost` and `valleyHitPenalty` from `src/valley.ts` and `hitOutcome` from `src/fighter-state.ts`, with their tests.
- `enemyShot()` and `enemyMissile()` multiply `vx` and `vy` by `survivalRules.shotSpeedShare`.

**Sound, `src/impact.ts`.** Two entries in `cueProfiles`: `shield: { start: 320, end: 1280, seconds: 0.42, gain: 0.22, steps: 0, grit: 0.1 }` and `playerDown: { start: 300, end: 55, seconds: 0.6, gain: 0.32, steps: 0, grit: 0.7 }`. Piece 10 sets the final levels.

**Tune panel.** `src/survival.ts` exports `survivalParams` with `sliderParam`, as `src/fighter-tuning.ts` does, and `applySurvivalValues`:

| Key | Label | Group | Default | Range | Step |
|---|---|---|---|---|---|
| `lives` | Lives at the start | Survival | 3 | 1 to 9 | 1 |
| `safe` | Safe time after losing a life | Survival | 2.5 s | 0.5 to 5 | 0.5 |
| `shotSpeed` | Enemy shot speed | Survival | 100% | 50 to 100 | 5 |

`src/tuning.ts`: `Tuning` gains `survival: SliderValues`, read with `readGroup` like `fighter`, listed in `tuningSummary` under the name `Survival`. `src/tune-panel.ts`: a folded **Survival** section after **Fighter**, built the same way. `src/main.ts`: `if (tuneMode) applySurvivalValues(tuning.survival)` beside the fighter's, and a `survival` callback. `newRun()` reads `survivalRules.lives`, so the slider needs **Restart with these values**; say so in the section's note.

**Saved keys.** A `survival` object inside the `shmup.tuning` JSON: `{ lives, safe, shotSpeed }`. Tuning saved before this loads with the defaults.

**The traces (ground rule 2).** `tools/trace/trace.mjs`: wherever it prepares a scene for a trace or for the summary (each `page.evaluate` that calls `window.__game.loop.sleep()`), also set `scene.invulnerable = true`. Two new traces fly with costs on: `survival-yard` (the Switchyard link at level 1, 40 s, fighter parked) and `survival-chips` (the Neon Port link at `loadout=max`, 40 s, collecting chips, then parked). Their lines add `lives`, `reserves`, both weapon levels and `safeSeconds` every third step.

**Tests.**
- `src/survival.test.ts`: `safeBlink` is 1 at 0 and alternates within a second; the sliders' defaults leave `survivalRules` as shipped; saved values are clamped.
- `src/tuning.test.ts`: tuning saved without `survival` loads; a changed life count appears in the summary.
- `src/shot-end.test.ts`: the shield pulse stays at its centre and lasts 0.5 s.
- The running scene (headless), from the Switchyard link at level 4 with no drones: a forced hit takes a life and a level from each weapon, a second hit 1 s later does nothing, a third after 2.6 s takes another. With one reserve banked: the hit clears every enemy shot, keeps the life, and the next hit 1.1 s later takes one. In the arrival, the valley fly-in, the demo and with Invulnerable on: hits count and cost nothing.

**Expected trace differences.** `flight-valley-ahead` and `flight-valley-free` lose their 250-point terrain costs. The other 13 are identical. Show the first differing line of each valley trace.

**Done when.** The above, and the two new traces are recorded and repeat exactly on a second run.

**Edward's check.** [Switchyard, full loadout](https://funkatron.github.io/Shmup/?loadout=max&encounter=yard). Until piece 6, a flight cannot end. Questions: does losing a life read clearly; is 2.5 s right; did the shield fire, and was it clear what happened.

---

### Piece 3. The display: lives, drone pips, reserves

**Today.** `src/arcade-display.ts` sets `HITS n` at the top right and `P4 M4 D3` at the bottom left, from `DisplayState`.

**Change.**
- `src/vector-font.ts`: three glyphs on the font's 6 by 10 grid. `^`, a fighter mark: `[3, 1, 6, 9, 3, 7, 0, 9, 3, 1]`. `*`, a full pip: `[3, 3, 5, 5, 3, 7, 1, 5, 3, 3]` and `[2, 5, 4, 5]`. `'`, an empty pip: `[3, 3, 5, 5, 3, 7, 1, 5, 3, 3]`. Add them to the alphabet in `src/vector-font.test.ts`.
- `DisplayState`: `lives?: number` and `droneHealth: number[]` (one entry per flying drone, its hit points). `hits` stays.
- `displayTexts`:
  - Top right, in the slot `HITS n` has: when `state.lives !== undefined`, the text `"^".repeat(lives)` in the number ink, right-aligned, with no label; otherwise `HITS n` as today (*P4*).
  - Bottom left, after `D3`: for each drone, `"*".repeat(hp) + "'".repeat(3 - hp)`, the groups one gap apart, in the drones ink. Then, one gap on, the banked reserves: `"*".repeat(reserves)` in the number ink (*P5*). The row must end left of the formation strip's first icon (`formationHudCentres()[0].x - formationHud.box / 2`); the test checks it with three drones and five reserves.
- `src/main.ts`, `drawArcadeDisplay`: `lives` is `this.run.lives` unless the flight is free of cost (`this.invulnerable || this.demo`), when it is `undefined`. `droneHealth: this.wing.drones.map((drone) => drone.hp)`.
- A drone that is hit shows it (Edward, 2026-12-24: he cannot tell when a Defensive drone is hit). `src/drones/drone-wing-state.ts`, `damage()`: before the tint, `drone.setTintFill(0xffffff)`, and `context.after(80, …)` restores `damagedTint[drone.hp]` if the drone still exists. `DroneContext` gains `after(ms, then)`, which the scene already has.

**Saved keys.** None.

**Tests.** `src/arcade-display.test.ts`: three marks for three lives and none of the word HITS; `HITS 4` when lives are undefined; pips for drones at 3, 2 and 1 hit points; five reserve marks; the row clear of the formation strip; every line inside the playfield. `src/drones/drone-wing-state.test.ts`: a hit drone is filled white, then tinted for its new health.

**Done when.** Traces identical (the display is drawn in `update()`). Checked by eye at 834 by 1112 with 3 lives, 3 drones at mixed health and 5 reserves, and in tune mode with Invulnerable on.

**Edward's check.** [Switchyard, full loadout](https://funkatron.github.io/Shmup/?loadout=max&encounter=yard): are the lives and pips readable at a glance.

---

### Piece 2b. The ship is destroyed, and a new fighter flies up

Edward, 2026-12-27: "I think the ship should explode if it's hit, and then a new fighter should fly up from below the screen." This replaces the instant respawn of 2026-12-25.

**What the player sees.**

| Time after the hit | What happens |
|---|---|
| 0 s | The fighter explodes and is gone. The flash, shake, sound and LIFE LOST stay as they are. |
| 0.5 s | A new fighter flies up from below the screen, straight below the wreck, engines lit. |
| 1.2 s | It arrives at y 400 and the player steers. The 2.5 s of safe time starts now. |
| 3.7 s | The blinking ends and hits cost again. |

Drones stay. They gather above the place the new fighter will arrive, and fire if the cannon is held. The shield does not destroy the ship: a hit that spends a reserve plays as it does today.

**New file `src/respawn.ts`** (pure, no Phaser).

```ts
export const respawnRules = { goneSeconds: 0.5, riseSeconds: 0.7, startY: 510, restY: 400 };
/** The seconds since the ship was destroyed. */
export type Respawn = { age: number };
export type RespawnView = { phase: "gone" } | { phase: "rising"; y: number } | { phase: "arrived" };
export function stepRespawn(respawn: Respawn, seconds: number): void; // age += seconds
export function respawnView(respawn: Respawn, rules = respawnRules): RespawnView;
```

`respawnView`: `gone` while `age < goneSeconds`; `arrived` from `goneSeconds + riseSeconds` on; between them `y = startY + (restY - startY) * (1 - (1 - t) ** 2)`, `t` being the share of `riseSeconds` flown.

**Change, `src/main.ts`.**
- `private respawn?: Respawn`, cleared in `create()`.
- `strikeFighter`, the `life` branch: replace the `"carrier"` blast with `phosphorBlast(this, x, y, "patrol")` at the wreck. Move the fragments and fringe out of `explode()` into `private scatter(x, y, hull)`, which `explode()` calls in the same place, and call `this.scatter(x, y, "carrier")` here. Do not call `explode()`: it counts a kill. Then `this.beginRespawn()`.
- `beginRespawn()`: `this.respawn = { age: 0 }`; `this.ship.setVisible(false)`; hide the pods; `this.ship.y = respawnRules.restY`, with `x` unchanged; `this.wing.restartHistory()`. The hidden sprite waits at the arrival point, so enemies aim there, drones gather there and the valley's sideways shift (`obstacleShift(ship.x)`) does not jump.
- `finishRespawn()`: `this.respawn = undefined`; `this.ship.setVisible(true)`; `this.positionPods()`.
- `positionPods()`: a pod is visible only when `!this.respawn` as well as at its cannon level.
- `advance()`, at the `stepSafety` call: while `this.respawn`, call `stepRespawn` in place of `stepSafety`, and `finishRespawn()` once arrived. The safe time therefore holds at its full value until the player has control, and `takeHit` returns `none` throughout without a new flag.
- While `this.respawn`, skip: `steerShip`, the shots inside `if (trigger.fires)`, `launchMissiles`, the chip pickup test (chips still fall), the radar's stepping and `drawRadar`, and the shield ring. Gear, formation and pause presses still work.
- `beginValleyFlyIn()` and `clearField()` call `finishRespawn()` first when a respawn is under way.
- Drawing, in `update()`: `private respawnInk`, cleared each frame. While rising, `drawFighterModel(respawnInk, { x: ship.x, y, yaw: 0, pitch: Math.PI / 2, roll: 0, scale: fighterScale, opacity: 1, thrust: 1, time })`, which matches the sprite where the arrival hands over to it. No blink while rising.

**Data flow.** A hit, `takeHit` (life, weapon levels, safe time), `strikeFighter`, `beginRespawn`, `advance` ages it, `respawnView`, `finishRespawn`.

**Saved keys.** None.

**README.** The Hits and lives section.

**Tests.** `src/respawn.test.ts`: gone just before 0.5 s; rising at 0.5 s from y 510; never above y 400; arrived at 1.2 s; many small steps and one large step agree. The running scene (headless), from the Switchyard link:
- a forced hit hides the ship at once, and 1.3 s later it is visible at the same x and y 400;
- holding left during the 1.2 s does not move it, and does after;
- the safe time reads 2.5 at arrival; a hit at 1 s and one at 3 s cost nothing, and one at 3.8 s costs a life;
- no cannon shot or missile leaves while it is away, and the drone count is unchanged;
- a hit 0.3 s before the valley fly-in, and one 0.3 s before the Super Warden is destroyed, both leave the ship visible;
- pausing while it is away freezes it.

**Expected trace differences.** `survival-yard` and `survival-crown`, from the first life lost. The others are identical.

**Edward's check.** [Switchyard, full loadout](https://funkatron.github.io/Shmup/?loadout=max&encounter=yard): is it plain that the ship was destroyed; is the new fighter back too soon, too late or about right.

---

### Piece 2c. Chips thrown from the wreck

Edward, 2026-12-27: "it should drop 3 chips corresponding to the levels lost. They should push forward at first from the explosion of the ship and then drift down." Asked what a life costs, he chose "Lose 2, throw 3": cannon and missiles drop a level, drones stay, and the third chip is a bonus drone chip.

**Rule (*P13*).** A cannon chip if the cannon lost a level, a missile chip if the missiles did, and always the drone chip. At cannon 1 and missiles 0 only the drone chip is thrown, because nothing else was lost.

**Change.**
- `src/survival.ts`: the `life` result gains `lost: ("cannon" | "missile")[]`, the tracks whose level fell.
- `src/pickups.ts`:
  - `maxFallingChips` goes from 4 to 7, so three thrown chips do not push out four falling ones. When there are too few spare, `throwSlots` picks the lowest falling ones, all three together.
  - `export const wreckChips = (lost: readonly ("cannon" | "missile")[]): ChipKind[] => [...lost, "double"]`.
  - `export type ChipMotion = { drift: number; rise: number; spread: number }`. `chipDrop` also returns `rise: 0, spread: 0`.
  - `throwRules = { rise: 330, spread: 70, settleSeconds: 0.6, topY: 44 }`.
  - `throwChip(index, count, x, y): Point & ChipMotion`: starts at the wreck, with `rise: 330`, `spread: (index - (count - 1) / 2) * 70` and `chipDrop`'s drift.
  - `stepChip(chip, motion, seconds)`: `x += (drift + spread) * seconds`; `y += (fallSpeed - rise) * seconds`; then multiply `rise` and `spread` by `Math.exp(-seconds / settleSeconds)`. A chip with any `rise` or `spread` left is kept between the side margins and below `topY`. With both at 0 the arithmetic is today's, so carrier chips do not change.
- `src/main.ts`: `chipDrifts: number[]` becomes `chipMotions: ChipMotion[]`. New `private throwChips(x, y, kinds)` places each chip; it does not touch `dropIndex`. `strikeFighter` keeps the wreck's position before `beginRespawn()` moves the sprite, then calls `this.throwChips(x, y, wreckChips(result.lost))`.

**How it flies** (calculated, not measured): each chip climbs about 93 px, peaks 0.95 s after the hit and passes the wreck's height again at 2.9 s. The player has control from 1.2 s. The outer two spread about 42 px each side.

**Balance to watch.** Catching all three returns both levels and adds a drone, or banks a reserve when four are flying. A life lost at full power can therefore leave the player with a shield. If that is too kind, the first change to try is no drone chip when four drones fly.

**Saved keys.** None.

**README.** The Hits and lives section.

**Tests.** `src/survival.test.ts`: `lost` is both tracks at 4 and 4, the cannon alone at 2 and 0, and empty at 1 and 0. `src/pickups.test.ts`: a thrown chip is above its start at 0.95 s, below it at 3 s, and near fall speed at 4 s; one thrown at y 60 never goes above y 44; one thrown at x 10 stays inside the margin; a dropped chip's path is unchanged; `wreckChips` for each case. The running scene: a hit at full loadout puts exactly three chips (P, M and D) up from the wreck with four carrier chips still falling; catching all three restores 4 and 4.

**Expected trace differences.** The two survival traces. `maxFallingChips` could change a trace only if five chips ever fell at once; show it if one does.

**Edward's check.** The same link: can he catch the chips; is it too easy to get everything back.

---

### Piece 4b. Does Select reach the game?

The bomb goes on A and speed moves to Select (−), by his choice. Select has never been measured on his controllers. On the iPad, L and R turned out not to reach the page at all, so this is measured before anything moves.

**Change.** `src/pad-report.ts`: `passButtons` gains `"Select"` after `"Start"`. `src/controller-page.ts`: add `Select` to `prompts` ("Press Select (−).") and `buttonNames` ("Select (−)"). No change to `controller.html`.

**Tests.** `src/pad-report.test.ts`: the pass asks for eight buttons and names Select's number.

**Edward's check.** The [controller test](https://funkatron.github.io/Shmup/controller.html) on the iPad with the Lite 2, and in Chrome on the Mac with the SN30 Pro. He pastes both reports. The SN30's report also settles whether its d-pad steers, if he presses each direction.

**If Select does not reach the page** on the iPad, stop and ask him where speed goes. Do not choose for him.

---

### Piece 4. Reserve cap and the surplus-chip bonus

**Today.** `chipEffect(kind, levels)` in `src/pickups.ts` returns `"reserve"` when every track is full, and `applyChip` in `src/main.ts` does `this.wing.reserves++` with no limit.

**Change.**
- `src/pickups.ts`: `ChipEffect` gains `"bonus"`. `chipEffect` takes `levels.reserves` and `reserveCap`; where it returned `"reserve"` it returns `"bonus"` once `reserves >= reserveCap`.
- `src/main.ts`, `applyChip`: pass `reserves: this.wing.reserves` and `survivalRules.reserveCap`. Case `"bonus"`: `const bonus = surplusBonus(this.run)`; `this.addScore(bonus)`; show the notice `BONUS ${bonus}` for 1 s by the mechanism `gearNoticeSeconds` uses (make that pair one small `notice: { text, seconds }` field, shared by both).
- Strings: `bonus: (points: number) => \`BONUS ${points}\`` in `src/arcade-display.ts`.

**Saved keys.** None.

**Tests.** `src/pickups.test.ts`: with everything full, a chip banks at 4 reserves and pays at 5. `src/survival.test.ts` already covers the rising bonus. The running scene: six chips at full loadout leave 5 reserves and a score 500 higher than five chips would.

**Expected trace differences.** None in the 15: no trace banks six reserves. If one does, show it.

---

### Piece 4c. The super bomb

**Built 2026-12-28 in three parts:** PR #189, the bomb on the B key and the touch deck; PR #191, the bomb on A and speed on Select; and PR #192, the rounded foot and the streams that feed it, by Edward's request after flying it. The picture described below is the first one.

Edward, 2026-12-27: "I'm thinking about some kind of super bomb." His choices: a button, beside the automatic shield; on A, with speed moved to Select; collected as chips; heavy damage ahead of the fighter; and "very wide too. I'm thinking half the width of the screen." Then: "The bomb blast should be very intense visually and have equal audio intensity."

**Needs first.** Piece 4b's measurement, and piece 9: the hold-to-slow trial shares A, so it is removed before A changes hands.

**What the player sees.** A press of A sends a wall of light up the screen from the fighter's nose, 180 px wide, half the playfield. It reaches the top in 0.35 s, burns until 0.8 s and leaves an afterglow until 1.4 s. It is the brightest and the loudest thing in the game. Everything it touches takes heavy damage once. Enemy shots inside it are destroyed; shots outside it are not. The fighter is safe for the 0.8 s it burns (Edward, 2026-12-28).

```
|        :##########:        |
|        :##########:        |   180 of 360 px
|        :##########:   o    |   o  a shot outside it survives
|        :##########:        |
|              ^             |   the fighter
```

**Rules.** Edward's answers of 2026-12-28, except the rows marked *P14*.

| Rule | Value |
|---|---|
| Held at the start of a run | 1 (his choice) |
| Most held | 3 |
| Bomb chips | Every fourth carrier chip is a bomb chip, unless three are held or one is already falling. |
| Damage | 75, once to each enemy (*P14*). Destroys everything up to a Reaper (50) and takes half of a patrol Warden (150). |
| Super Warden | Double damage: 150 of its 1,000, which is 15%. |
| Safe time | 0.8 s from the press, while the blast burns. The fighter blinks as it does in any safe time. The afterglow gives none. |
| Losing a ship | Bombs are kept. |
| Buildings | Not damaged. Roof guns are. (*P14*) |
| Aim | It stays where it was fired and does not follow the fighter. |
| One at a time | A press while one is burning does nothing and costs nothing. |

**New file `src/bomb.ts`** (pure, no Phaser).

```ts
export const bombRules = {
  start: 1, most: 3, everyDrops: 4, damage: 75, superWardenFactor: 2,
  halfWidth: 90, reachSeconds: 0.35, seconds: 0.8, glowSeconds: 1.4,
};
export type BombBlast = Point & { age: number };
/** Spends a bomb and starts a blast at the nose, or returns undefined with none held. */
export function fireBomb(run: { bombs: number }, nose: Point): BombBlast | undefined;
/** Makes the fighter safe while the blast burns, never shortening a longer safe time. */
export function shelterFighter(fighter: FighterState, rules = bombRules): void;
/** The damage one blast does: `damage`, times `superWardenFactor` for the Super Warden. */
export function bombDamage(superWarden: boolean, rules = bombRules): number;
/** The blast's box now, `top` rising from the nose to 0 over `reachSeconds`. */
export function blastBox(blast: BombBlast, rules = bombRules): { left: number; right: number; top: number; bottom: number };
/** Whether a target's hit area overlaps the box. */
export function blastTouches(blast: BombBlast, at: Point, area?: HitArea): boolean;
/** Whether carrier drop number `drop` (from 1) is a bomb chip. */
export function dropsBomb(drop: number, held: number, bombFalling: boolean): boolean;
export function drawBombBlast(ink: BombInk, blast: BombBlast): void;
```

The box is not moved inward at the sides: fired from the edge, half of it is off screen. It deals damage only until 0.8 s; the afterglow is a picture only.

**How it looks (*P15*).** All of it is additive, drawn by `drawBombBlast` unless noted.

| Time | Picture |
|---|---|
| 0 to 0.12 s | One full-screen white flash (`cameras.main.flash(120, 255, 255, 255)`). One flash, never a strobe. |
| 0 to 0.35 s | A white-hot front, 26 px deep and wider than the column by 10 px a side, races to the top, with a ring breaking from the nose. |
| 0 to 0.8 s | The column: a solid white core over the middle 60%, a teal body at 0.85 opacity to the full 180 px, and two jagged arcs of lightning down its sides that drift smoothly. Each bend's offset is a sum of two slow sines (under 3 Hz) of `blast.age` and the bend's index, so nothing jumps or flickers and no random numbers are used. |
| 0.8 to 1.4 s | The column narrows to its core and fades like phosphor, with embers drifting up. |
| Throughout | Camera shake for 700 ms at reach 0.05 (about 18 px; a lost life is 0.034). Each enemy destroyed adds its own explosion. |

The light stays inside the column after the first 0.12 s, so enemy shots beside it can still be read and dodged. `BombBlast` is therefore kept until 1.4 s (`glowSeconds: 1.4` in `bombRules`), and `blastTouches` returns false after `seconds`.

**How it sounds (*P15*).** The cue synth tops out near 0.3 and cannot carry this, so the bomb has its own sound in `src/impact.ts`: `bombSamples(rate: number, random: () => number): Float32Array`, 2.2 s, three layers mixed and scaled to a peak of 0.95:
- a crack: full-band noise, 0 to 0.06 s;
- a blast: a driven sine falling from 120 to 34 Hz over 0.9 s, with its overtones between 180 and 500 Hz kept strong, because the iPad's speakers play little below that;
- a roar: noise through a falling low-pass (2,400 to 180 Hz), dying away over 2.2 s, so the sound outlasts the light.

`CombatAudio.bomb()` plays it. Louder alone is not enough, because the game has no limiter and sounds that add up past 1 distort. So everything else ducks under it: a new `mix` gain node sits between every other sound (the voices included) and `output`; the bomb connects to `output` directly; `mix.gain` drops to 0.2 in 0.02 s, holds for 0.9 s and returns to 1 over 0.8 s. Muting still acts on `output`.

**Change.**
- `src/run-state.ts`: `RunState` gains `bombs: number` (`bombRules.start`) and `carrierDrops: number` (0).
- `src/actions.ts`: `bomb: { pad: [1], keys: ["KeyB"] }`. `gear` becomes `{ pad: [8], keys: ["KeyE"] }`. `layoutNumbers.letters` and `layoutNumbers.sn30Mac` gain an entry for 8 with the numbers measured in piece 4b.
- `src/pickups.ts`: `ChipKind` becomes `(typeof chipOrder)[number] | "bomb"`. `chipOrder` stays the three-track cycle, and `chipKindOf` searches `[...chipOrder, "bomb"]`. `nextChip` counts only the three tracks. `chipEffect("bomb", …)` returns a new effect, `"bomb"`, before any other rule, so a full loadout cannot turn it into a reserve.
- `src/pickup-chip.ts`: `"chip-bomb"`, colour `0xf4f7ff`, with an eight-ray star in place of a letter, because the B button is the cannon. `src/beam.ts`: its texture.
- `src/main.ts`:
  - `update()`: a fresh press of `bomb`, as `gear` is read, sets `this.bombDue`. It is ignored while paused, in the arrival, in the valley fly-in, in the demo, during a respawn, or with a blast burning.
  - `advance()`: when `bombDue`, `fireBomb(this.run, nose)`, `shelterFighter(this.run.fighter)`, `this.combatAudio.bomb()`, the flash and the shake above. Then, each step of a blast: every visible actor not yet struck (`private bombStruck = new Set<Image>()`) that it touches gets `owner.hit(actor, bombDamage(owner === this.bossHandler), this)`, where `owner` is `this.ownerOf(actor)`. Copy `this.actors` before the loop, as a hit can change it. Do not use `damageEnemy`: it counts a shot hit and would raise the accuracy figure. Each enemy shot inside the box ends through `endEnemyShot`.
  - `dropChip`: add one to `run.carrierDrops`; when `dropsBomb(…)`, use the bomb chip and leave `dropIndex` alone.
  - `applyChip`, case `"bomb"`: `run.bombs = Math.min(bombRules.most, run.bombs + 1)`.
  - The blast is cleared by `beginValleyFlyIn()` and `clearField()`.
- `src/impact.ts`: `bombSamples`, `CombatAudio.bomb()` and the `mix` node, as above.
- `src/vector-font.ts`: a star glyph. `src/arcade-display.ts`: `DisplayState.bombs`, one star for each bomb held, right-aligned in a row 6 px above the SPEED line. The pause panel gains a Bombs line.
- Touch: the deck's **A** becomes **Bomb** (`#bomb`, player-input role `bomb`). **Speed** moves to the service row beside Pause, at least 44 by 44 px, and keeps its id.
- `src/pad-report.ts`: the action's name. README: the controls table, the chips and the touch deck.

**Data flow.** A press, `bombDue`, `fireBomb` spends one from `run.bombs`, `shelterFighter` sets `run.fighter.safeSeconds` (which `takeHit` already reads and `stepSafety` counts down), `blastBox` each step, `bombDamage`, each handler's `hit`, then the usual score and kill counts.

**Tune panel and saved keys.** The Survival section gains `bombs` ("Bombs at the start", 0 to 3, default 1) and `bombDamage` ("Super bomb damage", 25 to 200, step 25, default 75; the Super Warden takes double whatever it is set to), saved in the `survival` object of `shmup.tuning`. Tuning saved before this loads with the defaults.

**Tests.** `src/bomb.test.ts`: none held fires nothing and stays at 0; the box is 180 px wide and reaches y 0 at 0.35 s; a target is touched at the edge and not 1 px past it; drops 4 and 8 are bombs, except with three held or one falling; `bombDamage` is 75, and 150 for the Super Warden; `shelterFighter` gives 0.8 s and leaves a longer safe time alone; a hit through `takeHit` just after firing costs nothing, and one after 0.8 s counts; the lightning's offsets move by no more than 2 px between steps of 1/60 s. `src/impact.test.ts` (new): with a seeded `random`, `bombSamples` peaks between 0.9 and 0.95, starts and ends at silence, and over its loudest 0.3 s has at least twice the RMS level of the `playerDown` cue (export `cueSamples(rate, kind, random)` from `synthCue` to compare). `src/actions.test.ts`: A is `bomb` and Select is `gear` in all three layouts. `src/pickups.test.ts`: a bomb chip at full loadout is still a bomb, and the three-track cycle is unchanged. `src/arcade-display.test.ts`: three stars clear the SPEED line and the formation strip. The running scene: one press at Crown Gate destroys a scout and a frigate in the column, leaves one outside it untouched, takes exactly 75 from a patrol Warden and 150 from the Super Warden, removes the shots inside only (a shot just beside the column is still legible in a screenshot at 0.2 s), and leaves the accuracy figure unchanged; Select changes speed; a press while the ship is away does nothing.

**Expected trace differences.** Any trace that reaches a fourth carrier drop, from that drop on. Show the first differing line of each.

**Review.** An independent review agent, as this changes play, controls and saved values.

**Edward's check.** [Crown Gate, full loadout](https://funkatron.github.io/Shmup/?loadout=max&encounter=crown): does the bomb look and sound as big as each other, on the iPad's own speakers and on headphones; is it worth saving; is it too strong against a Warden, or right against the Super Warden; is the safe time enough; does Select suit speed.

---

### Piece 5. Hull contact

**Today.** No handler tests the fighter against a hull. Drones do take contact damage (`drone-wing-state.ts`, `droneTouches`).

**Change.**
- `src/enemy-handler.ts`: `EnemyHandler` gains optional `contactArea?(actor): HitArea | undefined`. Export `coreArea(area: HitArea, share = survivalRules.contactCore): HitArea`, both halves multiplied by `share`.
- Each flying kind implements it as `coreArea(this.hitArea(actor))`: carrier, frigate, raider, Reaper, scout, striker, the Super Warden. The stalker returns `undefined` until it has finished climbing (its `ready` flag). The patrol Warden returns `undefined` while `state.age < patrolEntrySeconds`, so a Warden still rising from its hangar cannot be touched. The bastion and route handlers do not implement it (*P7*: ground guns have no contact).
- New `src/contact.ts`: `touchesHull(ship: Point, actor: Point, area: HitArea, radius: number)`: true when the fighter's centre is inside the box grown by `radius`. The radius is `fighterContactRadius = 6`, new in `src/fighter-shape.ts`.
- `src/main.ts`, in `advance()` after every handler has stepped and before `updateEnemyShots`: skip all of it when `isSafe(this.run.fighter)`, `this.lost`, `this.arrival`, `this.valleyFlyIn`, `this.demo` `this.respawn` or `this.invulnerable`. Otherwise, for each visible actor in `this.actors` (and the stalkers' sprites, as `clearSky()` gathers them): `const area = this.ownerOf(actor).contactArea?.(actor)`; if it touches, `this.ownerOf(actor).hit(actor, survivalRules.contactDamage, context)` with the context that handler's weapon hits use, then `this.strikeFighter("hull")`, then stop the loop. One contact a step is enough: the hit starts the safe time.
- The enemy's hit is not counted in `stats.hits` (it is not a shot). A kill by contact counts in the kills as any kill does, because the handler's `hit` does that.
- **Show hit areas** (`drawHitAreas`): draw each contact core in a fourth colour, and the fighter's contact circle. Add both to the README's list.

**Saved keys.** None.

**Tests.** `src/contact.test.ts`: inside, outside, and each edge at the radius. Each handler's test: its core is 60% of its hit area; the stalker's and the patrol Warden's are `undefined` until they are up. The running scene: a scout placed on the fighter is destroyed and a life is lost; a frigate loses 12 hit points and survives; nothing happens while safe, in the fly-in, or with a bastion gun under the fighter.

**Expected trace differences.** None: the traces fly with Invulnerable on, which skips contact. `survival-yard` may change if a hull reaches the parked fighter; show it.

**Edward's check.** [Neon Port, full loadout](https://funkatron.github.io/Shmup/?loadout=max&encounter=port) with **Show hit areas** on. Question: is the contact area fair, too big or too small.

---

### Piece 6. Game over, restart, and the end-of-run clock (defect 3)

**Today.** The Super Warden's `defeat()` calls `context.clearField()`, which sets `cleared`, and `context.after(5220, showDebrief)`, a Phaser timer. While `cleared`, `update()` returns early, so nothing can pause for those 5.2 s. There is no way to lose.

**Change.**
- `src/main.ts`: `private ending?: { kind: "cleared" | "lost"; seconds: number }`. `endRun(kind)` sets it with 5.22 s for cleared and 2.5 s for lost (*P8*), both named in `survivalRules` as `endSeconds`.
  - `"lost"`: `this.lost = true`; hide the fighter and its pods; `this.clearEnemyFire()`; the wing's drones are destroyed with a burst each. The world keeps running: `advance()` goes on, but `steerShip`, the cannon and missile triggers and chip pickup are skipped while `this.lost`. `takeHit` already returns `none`.
  - `"cleared"`: what `defeat()` does now, without the timer.
  - With piece 2b built, `strikeFighter` calls `beginRespawn()` and throws chips only when `last` is false. The last ship explodes the same way and no new fighter comes.
- `update()`: while `this.ending`, and not paused, count `ending.seconds` down by `delta / 1000`. At zero: `this.cleared = true`, then `showDebrief(this, ending.kind)`, and for the demo `location.reload()` as today. Start still toggles the pause during the count (the early return for `cleared` only applies once the panel is up).
- `src/handlers/boss-handler.ts`: `defeat()` calls `context.endRun("cleared")` in place of `clearField()` and `after()`. `BossContext` swaps those two for `endRun`. `showDebrief(context, kind)` sets the panel's `<strong>` from `debriefText.title[kind]`: `"GLASS MERIDIAN CLEAR"` or `"GAME OVER"`. `index.html` keeps the first as its static text.
- **Continue** (Edward, 2026-12-26; *P8a*, *P8b*). No page reload: the run must outlive the restart.
  - `src/run-state.ts`: `RunState` gains `continuesUsed: number` (0). `src/survival.ts`: `survivalRules.continues = Infinity`, and `continueRun(run, rules)`: `run.lives = rules.lives`; `run.score = 0`; `run.scoreCounted = false`; `run.nextExtend = rules.extendAt`; `run.surplusChips = 0`; `run.bombs = bombRules.start`; `run.fighter.safeSeconds = rules.safeSeconds`; `run.continuesUsed++`. `canContinue(run, rules)` is `run.continuesUsed < rules.continues`. The flight's stats are kept, so the debrief covers the whole run.
  - `index.html`: `#result` gains a second link, `#continue`, before `#again`, hidden by default. `showDebrief(context, "lost")` shows it when `canContinue`, focuses it, and labels `#again` with `debriefText.startOver`; on a clear it stays hidden and `#again` reads **Fly again** as now.
  - `src/main.ts`: `private continueFrom?: { time: number; boss: boolean }`, a module-level value set by `continueFlight()` and read in `create()` in place of the link's `encounter` when present. `continueFlight()`: `continueRun(this.run)`; set `continueFrom` from where the run ended (`districtStarts` entry for `routeSection(this.routeTime).id`, or the boss); hide `#result`; `this.scene.restart()`. `create()` must not make a new run when `continueFrom` is set: `newRun()` moves behind that check, and the wing's drone count and reserves are carried the same way (`RunState` gains `drones: number` and `reserves: number`, written by `endRun("lost")` before the drones are destroyed, read by `create()`).
  - The controller: once the debrief has typed (`flyAgainPressed`), B or Start follows the focused link; left and right on the D-pad move the focus between the two. Clicking or tapping either works as any link.
  - The Tune slider `continues` (0 to 10, where 10 reads "Unlimited"; default 10) joins `survivalParams` and the saved `survival` object.
- **Start over** is the old Fly again: the link keeps the flight's settings (`flyAgainHref`) and reloads the page.
- `strikeFighter`: the `last` branch calls `this.endRun("lost")`, replacing piece 2's stopgap.

**Saved keys.** None.

**Tests.** `src/survival.test.ts`: `continueRun` gives three lives, a zero score that no longer counts, and one more continue used; `canContinue` is false at the limit and always true when unlimited. `src/handlers/boss-handler.test.ts`: defeat asks for `endRun("cleared")`; the debrief's title for each kind; Continue is shown and focused on a loss with continues left, and hidden on a clear or at the limit. The running scene: lose in the Switchyard at cannon level 3 with two drones, press B: the flight restarts at the Switchyard's first pass with three lives, score 0, cannon level 3 and two drones, and `continuesUsed` is 1; with the slider at 0 only **Start over** is offered. The running scene: three forced hits 3 s apart end the run; the fighter is hidden; enemies still move during the count; Start pauses and resumes it; the panel reads GAME OVER after 2.5 s of unpaused time; a press of B before the debrief is typed does nothing, and after it reloads the same link. The boss link: destroying the Super Warden still shows the clear panel after 5.22 s, and Start pauses during it.

**Expected trace differences.** None in the 15 if the cleared path keeps its order of calls; `crossing-crown-boss` and the two boss flights are the ones to read. `survival-yard` now ends in the lost state.

**Edward's check.** [Switchyard at level 1](https://funkatron.github.io/Shmup/?encounter=yard) with only the controller: lose the run, read the debrief, fly again. This is M2's exit check, so it is repeated in piece 11.

---

### Piece 7. Extra lives and the clear bonus

**Change.**
- `src/run-state.ts`, `addPoints`: after adding, when the run still counts, `const won = extendsWon(run)`; `run.lives += won`; return `won`.
- `src/main.ts`, `addScore`: when `addPoints` returns more than 0, `this.combatAudio.cue("extend")` and the notice `EXTEND` for 1.5 s.
- `endRun("cleared")`: `this.addScore(this.run.lives * survivalRules.lifeBonus)` before the count starts, unless the flight is free of cost. `debriefReport` gains the line `debriefText.lifeBonus + bonus`.
- `src/impact.ts`: `extend: { start: 660, end: 1320, seconds: 0.5, gain: 0.16, steps: 5, grit: 0 }`.

**Saved keys.** None.

**Tests.** `src/run-state.test.ts`: crossing 30,000 adds a life once; a flight that does not count wins none; never more than five lives. `boss-handler.test.ts`: the bonus line. The running scene: a score set to 29,950 and one kill gives a fourth mark and the notice.

**Expected trace differences.** None: the traces' flights do not count.

---

### Piece 8. Super Warden: fan and entry (defect 5)

**Today.** `superWardenVolley` in `src/super-warden.ts` spreads `rules.shots` evenly about the aim, so an even count leaves a gap exactly where a still fighter is. `BossHandler.hit` takes damage from the moment it appears, 200 px above its place.

**Change (*P10*).**
- `superWardenVolley`, fan only: when `rules.shots` is even, turn the whole fan by half the gap between two shots (`rules.fanSpread / (rules.shots - 1) / 2` degrees), to the left on one volley and the right on the next. It takes a `volley` count for the side. One shot then passes through the aim point.
- `BossHandler.hit`: return before taking damage while its age is under `entrySeconds` (export it from `super-warden.ts`). The lock, the flash and the shot's own ending still happen.

**Tests.** `src/super-warden.test.ts`: for 4 and 6 shots, one shot's angle equals the aim; for 5, the fan is unchanged. `boss-handler.test.ts`: a hit at 1 s leaves its hit points whole; at 1.9 s it counts.

**Expected trace differences.** The two boss flights and `crossing-crown-boss`, from the first fan on, if the shipped fan has an even count; none if it is odd, in which case say so and leave the fan alone.

---

### Piece 9. Remove the hold-to-slow trial

Edward chose gears (2026-12-26). This comes before piece 4c, which gives the A button to the bomb.

**Change.** Delete: the `slow` action and its Shift keys (`src/actions.ts`), `slow` from `keyboardInput` (`src/keyboard.ts`), `slowShare`, the `slow` and `speedMode` sliders and `speedControls` (`src/fighter-tuning.ts`), the hold-to-slow branch of `fighterSpeed` (`src/speed-control.ts`), the `slow` line in `src/pad-report.ts`, and the Tune note and README lines about it. `gearsOn()` in `src/main.ts` becomes `!this.demo`. The two gear-speed sliders stay.

**Saved keys.** `speedMode` and `slow` are no longer read from the `fighter` object in `shmup.tuning`; `readGroup` drops them.

**Tests.** Remove the hold-to-slow cases; `tuning.test.ts`: a saved `speedMode: 2` is ignored and gears fly.

**Done when.** Traces identical; `grep -rniE "holdToSlow|slowShare|speedMode" src` prints nothing.

---

### Piece 10. Sound levels

Edward, 2026-12-24, on the iPad's speakers: the hit on his fighter is covered by the cannon, and enemy fire is too quiet. He chose to fix both with M2.

**Measured, 2026-12-28.** Each sound was made by the game's own code at 48 kHz. The figure is its loudest 100 ms against the cannon held at 8 shots a second, after a filter that stands in for a small speaker (nothing much below 300 Hz). The filter is a guess at the iPad, not a measurement of it.

| Sound | Against the cannon |
|---|---|
| Super Warden's growl, patrol Warden's growl | −2.1 dB, +2.7 dB |
| Drone beam | +3.6 dB |
| **Hit on the fighter that costs nothing** (`playerHit`) | **+4.8 dB** |
| **Enemy fire** (`incoming`) | **+5.1 dB** |
| Missiles | +6.5 dB |
| Shield, ship lost (`playerDown`) | +10.8 dB, +10.9 dB |
| Explosions: scout, carrier, raider | +12.2 dB, +13.8 dB, +14.0 dB |
| Super bomb | +16.5 dB |

So the cannon alone does not account for what he heard. The two sounds he missed are among the quietest in the game, 7 to 9 dB under an explosion, and in a fight they compete with cannon, beams, missiles and explosions at once.

**Built** (`src/sound-levels.ts`, `src/impact.ts`):

| Sound | Change |
|---|---|
| Enemy fire, `playerHit` | Played at twice the level (+6 dB) |
| `playerDown`, `shield` | Level unchanged. `playerDown` stays where it is so the super bomb is still at least twice as loud |
| Weapons and explosions | Drop to 35% (−9 dB) under `playerHit`, `playerDown` and `shield`: 10 ms down, 150 ms held (350 ms for `playerDown`), 150 ms back. They now share a bus, `battle`, which feeds `mix` |
| Tune panel | A folded **Sound** section: **Enemy fire** and **Hits on your fighter**, 0 to 200%. The second covers all three hit sounds |

**Saved keys.** A `sound` object inside the `shmup.tuning` JSON: `{ enemyFire, fighterHit, enemyHit }`, each 100 by default. Tuning saved before this loads with the defaults.

**Added the same day, at his request:** a thud when a shot lands on an enemy that survives it (`enemyHitSound`), with a third slider, **Your hits on enemies**. See the log.

**Edward's check,** on the iPad's speakers, with the [Switchyard, full loadout](https://funkatron.github.io/Shmup/?loadout=max&encounter=yard&tune). Can he hear enemy fire; is a hit plain over his own guns; does the drop in his guns sound right or like a fault.

---

### Piece 11. Tuning pass with Edward, and the touch check

**The numbers to settle,** with the Survival sliders and his hits by district from piece 0:
- lives at the start, the safe time, the enemy shot speed;
- the extend scores and the life bonus (*P9*), from what his full run scores;
- the contact core (*P7*).

Whatever he settles becomes the defaults in `survivalRules`, in one PR, with the combat summary before and after.

**Touch (*P12*).** In headless Chromium with touch, with no controller: steer by drag, lose a run, tap **Fly again**. The deck's A changes speed while another finger steers (already tested). Record it as simulated. Edward tries the same by hand if he wishes.

**M2's exit check.** With only the Lite 2, on the iPad: a run is lost and restarted. Edward says whether a hit now matters.

---

## Risks, and what to check first

| Risk | First check |
|---|---|
| Three lives are far too few against today's enemy fire. | Piece 0's numbers before piece 2 merges. The shot-speed and lives sliders are in piece 2 for this reason. |
| A hit lands in the same step the shield clears the shots, and a second shot takes a life. | The 1 s of safety starts inside `takeHit`, before the shots are cleared. Piece 2's scene check fires two shots in one step. |
| Contact with the 300 px Super Warden or a climbing Warden feels unfair. | Piece 5's exemptions, and **Show hit areas** in Edward's check. |
| The world running on after the last life leaves something firing at a hidden fighter. | Piece 6's scene check watches for page errors and for hits counted after the loss. |
| The debrief or the clear changes order and the traces differ. | Read `crossing-crown-boss` first in piece 6. |
| Select does not reach the page on the iPad. | Piece 4b, before any button moves. |
| Dying at full power costs almost nothing once all three chips are caught. | Edward's check of piece 2c. |
| The bomb makes the Wardens too easy. | Its damage slider, in Edward's check of piece 4c. |
| The pip row runs under the formation strip. | Piece 3's test at three drones and five reserves. |
| Saved tuning from before fails to load. | The `readTuning` tests in pieces 2 and 9. |

## Still to ask Edward

1. P8a is answered: weapons and drones are kept, the score goes back to 0, and there is no high score (2026-12-28).
2. P13, and any other proposal he would change. He went through P14 and P15 on 2026-12-28.
3. After flying build `98062f1` or later: did the shield fire, and was it plain; was a lost life plain; do lives and pips read at a glance. He had not flown it on 2026-12-27.
