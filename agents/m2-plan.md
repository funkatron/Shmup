# M2: survival and the core loop

Written 2026-12-26, for `main` at `e4ae1c9`. Nothing here is built. No M2 game code is written until Edward has seen this plan.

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
| Damage model | Three lives. One hit costs a life, with an instant respawn, about 2.5 s of safety and partial power loss. | 2026-12-25 |
| Drones | Armour in every formation, shown as pips. | 2026-12-25 |
| Hit radius | 16 px. | 2026-12-25 |
| Speed | Three gears on A: 170, 210, 280 px/s. Not hold to slow. | 2026-12-26 |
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
| P8a | A continue restarts at the start of the district where the run ended (the Super Warden counts as its own), with three lives, the weapons and drones the run had when it was lost, and the score back to 0. A continued run does not set the high score. The debrief shows how many continues were used. |
| P8b | Until M3's options screen exists, the number of continues is a **Continues** slider in the Tune panel's Survival section: 0 to 9, or unlimited (the default). |
| P9 | Extra lives stop at five lives. A cleared flight adds 5,000 for each life left. The scores (Edward's, above) are checked against his first full run. |
| P10 | The Super Warden's fan always sends one shot at the fighter, and the Super Warden takes no damage for the 1.8 s it drops in (defect 5). |
| P11 | A district's second patrol Warden is still skipped if the first is flying. Left for M4's re-authoring. |
| P12 | One-finger play gets no new control. The shield needs none, and speed is on the touch deck's A. |

## Ground rules for every piece

1. One piece is one PR. `npm run format:check`, `lint`, `typecheck`, `test`, the build and `npm run smoke` pass.
2. **Traces.** The 15 traces and the combat summary fly with hits costing nothing from piece 2 on (rule in piece 2), so they keep covering the whole route at fixed weapon levels. A piece that says "traces identical" is compared with `npm run trace -- compare` against a clean worktree of `main`. A piece that changes play shows each difference and its cause in the log.
3. Anything drawn or decided in `update()` is outside the traces. Check it in the running scene (headless Chromium, the page's own `update()`), and report it apart from anything Edward played.
4. Significant pieces (2, 5, 6, 7) get an independent review agent before merging. Merge when CI is green; confirm the deployed commit.
5. Each piece ends with a clickable playtest link and a multiple-choice question. Edward's notes take priority over the next piece.
6. Strings stay together per module. No sentence is built by joining pieces.

## Order

| Piece | What | Changes play | Size |
|---|---|---|---|
| 0 | Hits by district in the debrief | No | S |
| 1 | `src/survival.ts`: the rules, as pure functions | No | M |
| 2 | Hits cost: lives, safe time, power loss, the shield | Yes | L |
| 3 | The display: lives, drone pips, reserves | No | M |
| 4 | Reserve cap and the surplus-chip bonus | Yes | S |
| 5 | Hull contact | Yes | M |
| 6 | Game over, restart, and the end-of-run clock (defect 3) | Yes | M |
| 7 | Extra lives and the clear bonus | Yes | S |
| 8 | Super Warden: fan and entry (defect 5) | Yes | S |
| 9 | Remove the hold-to-slow trial | No | S |
| 10 | Sound levels | Yes | S, outlined only |
| 11 | Tuning pass with Edward, and the touch check | Yes | M |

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

### Piece 5. Hull contact

**Today.** No handler tests the fighter against a hull. Drones do take contact damage (`drone-wing-state.ts`, `droneTouches`).

**Change.**
- `src/enemy-handler.ts`: `EnemyHandler` gains optional `contactArea?(actor): HitArea | undefined`. Export `coreArea(area: HitArea, share = survivalRules.contactCore): HitArea`, both halves multiplied by `share`.
- Each flying kind implements it as `coreArea(this.hitArea(actor))`: carrier, frigate, raider, Reaper, scout, striker, the Super Warden. The stalker returns `undefined` until it has finished climbing (its `ready` flag). The patrol Warden returns `undefined` while `state.age < patrolEntrySeconds`, so a Warden still rising from its hangar cannot be touched. The bastion and route handlers do not implement it (*P7*: ground guns have no contact).
- New `src/contact.ts`: `touchesHull(ship: Point, actor: Point, area: HitArea, radius: number)`: true when the fighter's centre is inside the box grown by `radius`. The radius is `fighterContactRadius = 6`, new in `src/fighter-shape.ts`.
- `src/main.ts`, in `advance()` after every handler has stepped and before `updateEnemyShots`: skip all of it when `isSafe(this.run.fighter)`, `this.lost`, `this.arrival`, `this.valleyFlyIn`, `this.demo` or `this.invulnerable`. Otherwise, for each visible actor in `this.actors` (and the stalkers' sprites, as `clearSky()` gathers them): `const area = this.ownerOf(actor).contactArea?.(actor)`; if it touches, `this.ownerOf(actor).hit(actor, survivalRules.contactDamage, context)` with the context that handler's weapon hits use, then `this.strikeFighter("hull")`, then stop the loop. One contact a step is enough: the hit starts the safe time.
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
- `update()`: while `this.ending`, and not paused, count `ending.seconds` down by `delta / 1000`. At zero: `this.cleared = true`, then `showDebrief(this, ending.kind)`, and for the demo `location.reload()` as today. Start still toggles the pause during the count (the early return for `cleared` only applies once the panel is up).
- `src/handlers/boss-handler.ts`: `defeat()` calls `context.endRun("cleared")` in place of `clearField()` and `after()`. `BossContext` swaps those two for `endRun`. `showDebrief(context, kind)` sets the panel's `<strong>` from `debriefText.title[kind]`: `"GLASS MERIDIAN CLEAR"` or `"GAME OVER"`. `index.html` keeps the first as its static text.
- **Continue** (Edward, 2026-12-26; *P8a*, *P8b*). No page reload: the run must outlive the restart.
  - `src/run-state.ts`: `RunState` gains `continuesUsed: number` (0). `src/survival.ts`: `survivalRules.continues = Infinity`, and `continueRun(run, rules)`: `run.lives = rules.lives`; `run.score = 0`; `run.scoreCounted = false`; `run.nextExtend = rules.extendAt`; `run.surplusChips = 0`; `run.fighter.safeSeconds = rules.safeSeconds`; `run.continuesUsed++`. `canContinue(run, rules)` is `run.continuesUsed < rules.continues`. The flight's stats are kept, so the debrief covers the whole run.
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

Edward chose gears (2026-12-26).

**Change.** Delete: the `slow` action and its Shift keys (`src/actions.ts`), `slow` from `keyboardInput` (`src/keyboard.ts`), `slowShare`, the `slow` and `speedMode` sliders and `speedControls` (`src/fighter-tuning.ts`), the hold-to-slow branch of `fighterSpeed` (`src/speed-control.ts`), the `slow` line in `src/pad-report.ts`, and the Tune note and README lines about it. `gearsOn()` in `src/main.ts` becomes `!this.demo`. The two gear-speed sliders stay.

**Saved keys.** `speedMode` and `slow` are no longer read from the `fighter` object in `shmup.tuning`; `readGroup` drops them.

**Tests.** Remove the hold-to-slow cases; `tuning.test.ts`: a saved `speedMode: 2` is ignored and gears fly.

**Done when.** Traces identical; `grep -rniE "holdToSlow|slowShare|speedMode" src` prints nothing.

---

### Piece 10. Sound levels (outline only)

Edward, 2026-12-24, on the iPad's speakers: the hit on his fighter is covered by the cannon, and enemy fire is too quiet. He chose to fix both with M2.

This piece is **not planned to the standard of the others**. It needs `CombatAudio.projectile` and the mix in `src/impact.ts` read and measured first, and then a listening test only he can do. Before it starts, write a one-page addendum here with: the measured level of each cue against the cannon, the new gains, whether the cannon ducks for 150 ms under `playerHit` and `playerDown`, and two Tune sliders if he wants to set the balance by ear.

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
| The pip row runs under the formation strip. | Piece 3's test at three drones and five reserves. |
| Saved tuning from before fails to load. | The `readTuning` tests in pieces 2 and 9. |

## Still to ask Edward

1. P8a: what a continue keeps (weapons and drones kept, score to 0, no high score) is the agent's proposal. Ask him when piece 6 is ready to play.
2. Any other proposal he would change.
