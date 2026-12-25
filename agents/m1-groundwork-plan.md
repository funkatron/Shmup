# Plan: M1 groundwork

Status: **draft, with Edward's four answers of 2026-12-25 folded in** (see the end). No game code changes until he says to start. Where a choice is the agent's own and not something Edward said, it is marked *proposal*.

Line numbers refer to `main` at commit `cf6e578`.

## Goal

Build the footings the damage model (M2), the shell (M3) and the stage format (M4) need, without changing how the game plays. This is M1 in section 6 of [game-review-2026-12-25.md](game-review-2026-12-25.md), with Edward's answers to decisions 4 and 8 (section 7).

After M1:

- a hit on the fighter goes through one function, ready for M2 to make it cost a life;
- the fighter's weapons and the run's score live in plain modules a test can reach without a scene;
- chip pickups, the controls and saved values each have one home;
- enemy shots cannot pass through the fighter between steps;
- the Tune panel can trial a smaller hit radius and two speed controls;
- the live game steps at a fixed 1/60 s, the same arithmetic the seeded traces already check;
- CI loads the built game in a browser before it deploys.

## Out of scope

- Lives, respawn, game over, hull contact, drones as armour, any enemy fire or durability tuning (M2).
- Title, tally, pause menu, restart without a reload (M3).
- The stage format, spawn lists, audio buses, music (M4).
- Agreeing the keyboard map (issue #49). The action map carries today's keys.
- A touch control for the speed trial. One-finger play has no spare control; its design is M2's.
- Moving tweens and timers onto the game clock. Explosion debris and the boss's death sequence stay on Phaser's clock.
- The four design tools under `tools/` and their own saved keys.

## Assumptions

- The order things happen inside `advance()` is behaviour. No piece reorders it.
- The seeded traces are the proof of "unchanged". The trace tool (`tools/trace/trace.mjs`) reaches into the scene by name, so those names are a contract (see Ground rules).
- A fighter's position stays on its sprite (`scene.ship`). The flight traces set `scene.ship.x` and `.y` directly each frame, so a state object that owned the position would make every trace useless.
- Tuned values still apply only with `?tune`, so every new slider leaves normal play and the traces at today's values.
- The merge rule is Edward's standing one: merge when CI is green, after an independent review for a significant change, then confirm the deployed commit.

## Ground rules for every piece

1. **One piece, one PR, one log entry.** Each PR updates `agents/log.md` with the rationale, the checks actually run, and what is not checked on the iPad.
2. **Baseline first.** Before touching `src/`, record the baseline from a clean checkout:
   - `git worktree add ../shmup-base origin/main` (outside the repository folder), link `node_modules` into it, and there run `npm run trace -- record before`.
   - Copy `../shmup-base/tools/trace/out/before` to `tools/trace/out/before` in the working tree.
   - After the change: `npm run trace -- record after`, then `npm run trace -- compare before after`.
   - Done when the compare prints `identical` for all 15 files. Run one recording at a time (two at once can run out of memory and silently drop traces).
3. **The trace tool is not edited in a PR that changes `src/`.** Piece 5c is the one exception and says how.
4. **Names the trace tool reads keep their name and meaning** on the scene:
   `ship`, `arrival`, `introTime`, `advance(deltaMs)`, `paused`, `cycleFormation()`, `setLoadout(loadout)`, `score`, `stats` (`hitsTaken`, `terrainHits`, `hits`, `chips`, `beams`, `killsByClass`, `wardens`), `chip` (`visible`, `texture.key`, `setVisible`), `enemyShots[]` (`sprite`, `vx`, `vy`, `missileAge`), `missiles`, `wing.drones`, `beams.beams`, `strip.name`, `playerInput` (`touch`, `drag`, `keysHeld`), `patrolHandler` and `bossHandler` (`sprite`, `hp`, `meter`, `beam`), the inks `enemyMissileInk`, `stageInk`, `pickupInk`, `lockOverlay`, and the methods `damageBuilding` and `terrainImpact`. The text `new Phaser.Game({` must stay in `src/main.ts`.
5. **`advance(deltaMs)` stays callable on its own** with one number, and reads the controller itself, because the traces call it directly.
6. **Checks for every PR:** `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, the trace compare, and one headless Chromium flight at 834 × 1112 with no new console messages. Headless results are reported as simulated, separately from anything Edward plays.
7. **Review.** Every piece changes shared game code, so each gets one independent review agent (smaller model, pointed at `git diff origin/main...HEAD`, about 250 words) before merging.
8. **Model.** Each piece is a refactor the traces guard: a standard model, no ultracode. Say so in one line at the start of each piece.

## The pieces, in order

| # | Piece | Size | Traces | Needs Edward |
|---|---|---|---|---|
| 0 | Browser smoke test in CI | S | none | no |
| 1 | One entry point for a hit on the fighter | S | identical | no |
| 2 | Split the hit-radius constants | S | identical | no |
| 3 | Swept enemy shots (defect 12) | S | identical, or a graze explained | only if a trace changes |
| 4 | Fighter state and run state | M | identical | no |
| 5a | Pickups module, still one chip | M | identical | no |
| 5b | Trace tool reads a list of chips | S | identical | no |
| 5c | Several chips at once | S | change where two chips overlap | OK on the rule; a look on the iPad |
| 6a | Controller test page | S | none | he opens it and pastes its report |
| 6b | Pad and keyboard action map, with the actions moved | M | identical | a flight on the iPad |
| 7 | One save module | S | identical | no |
| 8 | Fairness trials in the Tune panel | M | identical at defaults | iPad trial |
| 9 | Fixed 1/60 s step, merged as the default | S | identical | a frame reading before; his verdict after |

Each piece leaves the project building and passing its tests. Piece 0 goes first so every later piece has it. Pieces 1 to 4 are in dependency order. 5, 6 and 7 are independent of each other; 6a comes before 6b. 8 needs 2, 3 and 6b. 9 goes last, alone, so it can be reverted cleanly.

---

### Piece 0. Browser smoke test in CI

**Done** (PR #138, 2026-12-25). Edward's answer: yes, as the first piece. What was built differs from the first draft of this piece in two ways, both found by testing it against a deliberate fault; see the log.

The scene (`main.ts`, 1,757 lines) has no test, and `main` deploys by itself. M1 changes that file in nearly every piece.

- `package.json`: dev dependency `playwright`, pinned to exactly `1.63.0` (Apache-2.0, maintained by Microsoft, about 19 MB installed, not shipped). That is the version whose Chromium the cloud agent sessions carry, where browser downloads are switched off. A different version would stop `tools/trace` working there. New script `"smoke": "node tools/smoke/smoke.mjs"`.
- `tools/smoke/smoke.mjs` (new): serves `dist` with `vite preview` on 127.0.0.1 and opens two flights in headless Chromium at 834 × 1112:
  1. `?loadout=max&encounter=yard&res=1` for 600 drawn frames. Each frame is at least 1/60 s of game time, so this is the arrival and several seconds of the Switchyard.
  2. `?tune&loadout=max&encounter=yard` at the default render scale, until the frame meter (`#frames`) reports.

  A flight fails on any page error or console error, if the canvas or the build line (`#build`) is missing, if two pictures of the playfield ten frames apart are the same (the game's loop has stopped), or if it has not finished in five minutes (the page is stuck). Warnings do not fail it.
- `.github/workflows/integration-check.yml`: after the build step, `npx playwright install --with-deps chromium`, then `npm run smoke`. Both sit before the Pages upload, so a red smoke test blocks the deploy.
- `tools/trace/trace.mjs`: only its header comment changes.
- `eslint.config.js` and the two format scripts cover `tools/smoke/*.mjs`.

**Why frames, and why render scale 1.** A flight cannot be measured by the clock: when frames come slowly, Phaser caps the time it hands the game, so 15 s of headless wall time can be only a few seconds of flight. Frames are a floor on game time. At the default scale software rendering draws about 7 frames a second, so 600 frames would take over a minute; at scale 1 it draws about 30.

**Done when.** On a scratch branch, a deliberate `throw` in the flight turns CI red at the smoke step. Without it, CI is green and the deploy runs.

---

### Piece 1. One entry point for a hit on the fighter

**Today.** Three places count a hit, each a little differently:

| Where | Counts | Score | Burst | Cue |
|---|---|---|---|---|
| Terrain, `src/main.ts:891-903` | `hitsTaken`, `terrainHits` | `addScore(-terrainHitCost(...))`, called even when the cost is 0 | at the fighter | once per obstacle |
| `fighterStruck()`, `src/main.ts:1578-1582`, called by the Super Warden's beam (`src/handlers/boss-handler.ts:217`) and the Reaper's blade (`src/handlers/reaper-handler.ts:153`) | `hitsTaken` | none | at the fighter | once per call |
| Enemy shots, `src/main.ts:1703-1714` | `hitsTaken` | none | at the fighter | once per step, after the loop |

**Change.**

- `src/fighter-state.ts` (new):
  ```ts
  export type HitSource = "shot" | "terrain" | "blade" | "beam";
  export type HitOutcome = { terrain: boolean; scoreCost: number };
  /** What one hit on the fighter does. M2 adds the life lost, the invulnerable time and the power lost here. */
  export function hitOutcome(source: HitSource, score: number, invulnerable: boolean): HitOutcome;
  ```
  `terrain` is `source === "terrain"`. `scoreCost` is `terrainHitCost(score, invulnerable)` (from `src/valley.ts`) for terrain and 0 otherwise.
- `src/main.ts` (changed): new `private strikeFighter(source: HitSource)`, in exactly this order:
  1. `const outcome = hitOutcome(source, this.score, this.invulnerable)`
  2. `this.stats.hitsTaken++`
  3. if `outcome.terrain`: `this.stats.terrainHits++`, then `this.addScore(-outcome.scoreCost)`. Keep the call when the cost is 0: `addScore` also latches `scoreCounted`.
  4. `this.burst(this.ship.x, this.ship.y)`
  5. if `source === "shot"`: set a new field `private shotCueDue = true`; otherwise `this.combatAudio.cue("playerHit")`.
  - The terrain loop calls `this.strikeFighter("terrain")` after `struckObstacles.add`.
  - `updateEnemyShots` calls `this.strikeFighter("shot")` on a hit, and after the loop plays the cue once if `shotCueDue`, then clears it. The local `playerHit` goes.
  - `fighterStruck(source: "blade" | "beam")` becomes `this.strikeFighter(source)`.
- `src/flight-context.ts` (changed): `fighterStruck(source: "blade" | "beam"): void`.
- `src/handlers/boss-handler.ts:217` passes `"beam"`; `src/handlers/reaper-handler.ts:153` passes `"blade"`.

**Data flow.** Collision test → `strikeFighter(source)` → `hitOutcome` → stats, score, burst, cue. No saved keys.

**Tests.**
- `src/fighter-state.test.ts` (new): no score cost for shot, blade or beam; terrain costs 250, never more than the score, and 0 while invulnerable.
- `src/handlers/boss-handler.test.ts` and `reaper-handler.test.ts`: the recorded call is `["fighterStruck", "beam"]` and `["fighterStruck", "blade"]`.

**Done when.** `grep -n "hitsTaken++" src/*.ts src/**/*.ts` prints one line, inside `strikeFighter`. Traces identical.

---

### Piece 2. Split the hit-radius constants

**Done** (2026-12-25; see the log). Built as written. The line numbers below are from before the change.

**Today.** `fighterHitRadius` (16 px, `src/fighter-shape.ts:42`) is four different things: the radius enemy shots hit (`src/enemy-shot.ts:29`), the radius terrain hits (`src/valley.ts:18`), the base of the pickup reach (`fighter-shape.ts:44`, 16 − 8 = 8) and half of the drones' ram radius (`src/drone-fire.ts:30`, 2 × 16 = 32). Shrinking it for fairness would move all four.

**Change.**

- `src/fighter-shape.ts`: remove `fighterHitRadius`. Add
  - `fighterShotRadius = 8 * fighterScale` (16): enemy shots and missiles;
  - `fighterTerrainRadius = 8 * fighterScale` (16): valley buildings;
  - `fighterPickupReach = 8`, a plain number with its comment kept.
- `src/valley.ts:18`: `shipRadius = fighterTerrainRadius`.
- `src/enemy-shot.ts:29`: uses `fighterShotRadius`.
- `src/drone-fire.ts:30`: `ramRadius: 32`, with a comment that it began as twice the fighter's radius. The weapons slider reads the rule, so its default is unchanged.
- `src/main.ts:1132` (the `?tune` hit-area overlay): draw the terrain circle in `hitAreaInk.terrain`, then the shot circle in `hitAreaInk.own` on top. While both are 16 the picture is as today.

The beam margin (8 px, `boss-handler.ts:45`) and the blade reach (5.5 px, `reaper-handler.ts:44`) are already their own numbers and are left alone.

**Tests.** `src/fighter-shape.test.ts`: the three values are 16, 16 and 8. `src/drone-fire.test.ts`: `ramRadius` is 32. These pin approved values through the split.

**Done when.** `grep -rn "fighterHitRadius" src tools` prints nothing. Traces identical.

---

### Piece 3. Swept enemy shots (defect 12)

**Built** (PR #149, 2026-12-25; see the log). Traces identical; the combat summary's weaving fighter takes 18 more hits, each a real graze. `tools/weapons/guard-preview.ts` also calls the rule and changed with it.

**Today.** A shot is tested only where it ends each step (`shotHitsFighter(sprite, this.ship)`, `main.ts:1703`). The fastest shot is the raider's at 350 px/s (`src/raider.ts:30`): 5.8 px in a 1/60 s step, and 17.5 px in the 50 ms slice a slow frame gets today. A shot can clip the circle's edge between two tests and miss. With a smaller radius (piece 8) it could pass clean through.

**Change.**

- `src/enemy-shot.ts`:
  ```ts
  /** The shortest distance from `point` to the segment `from`–`to`. */
  export function distanceToSegment(point: Point, from: Point, to: Point): number;
  /** Whether a shot that flew from `from` to `to` this step touched the fighter's hit circle. */
  export const shotHitsFighter = (from: Point, to: Point, fighter: Point, radius: number) =>
    distanceToSegment(fighter, from, to) <= radius;
  ```
  A zero-length segment is the distance to the point.
- `src/main.ts:1703`: `shotHitsFighter(from, sprite, this.ship, fighterShotRadius)`. `from` is already taken at line 1683.
- The wall test and the drone catch before it stay as they are, in the same order. The drone catch stays a point test: its radius (10 or 20 px) is not being shrunk. Sweeping it is a note for M2, when drones become armour.

**Tests.** `src/enemy-shot.test.ts`: ends inside (as before); passes through and ends outside (new hit); starts inside; a parallel pass just outside the radius misses; zero-length segment; a radius of 4.

**Traces.** Expected identical. A difference is possible only where a shot grazes the circle's edge within one step. If a trace differs:
1. Do not merge. Find the first differing line; it should be a `taken` count one higher.
2. In the PR, show that frame's shot `from`, `to`, the fighter's position, the swept distance (≤ 16) and the end-point distance (> 16).
3. Ask Edward to accept the new recording as the baseline. This is the fix working, but it is his call.

Also run `npm run trace -- summary` before and after, and put both tables in the log.

**Done when.** Tests pass; traces identical, or the graze is shown and accepted.

---

### Piece 4. Fighter state and run state

**Built** as written (PR #150, 2026-12-25; see the log, which has a note for M3 on restarting without a run).

**Today.** The weapon levels, the score, whether the score still counts, and the flight's stats are fields of `FlightScene` (`main.ts:162, 192, 200-201, 306`), reset in `create()`. They die with the scene. M2's lives and M3's restart need them to outlive it.

**Definition.** "Pure" here means: no Phaser, DOM, storage or audio. Plain records, changed only through the functions of their own module. The stats counters are the exception: the scene and handlers keep incrementing them in place, as today.

**Change.**

- `src/fighter-state.ts` (extended):
  ```ts
  export type FighterState = { cannonLevel: number; missileLevel: number };
  export const newFighter = (): FighterState => ({ cannonLevel: 1, missileLevel: 0 });
  /** Sets both weapon levels, as the playtest loadout does. Drones are the wing's. */
  export function setWeapons(fighter: FighterState, loadout: { cannon: number; missiles: number }): void;
  ```
- `src/run-state.ts` (new):
  ```ts
  export const newFlightStats = () => ({ ... });            // moved unchanged from main.ts:146-158
  export type FlightStats = ReturnType<typeof newFlightStats>;
  export type RunState = { score: number; scoreCounted: boolean; stats: FlightStats; fighter: FighterState };
  export const newRun = (): RunState;                        // score 0, counted, fresh stats, newFighter()
  /** Adds points and latches `scoreCounted` off once any are scored in the demo or while invulnerable. */
  export function addPoints(run: RunState, points: number, flight: { demo: boolean; invulnerable: boolean }): void;
  ```
  `addPoints` uses `stillCounts` from `src/high-score.ts`.
- `src/main.ts`:
  - `init(data: { run?: RunState })`: `this.run = data.run ?? newRun()`. Phaser calls it before `create()`. Nothing passes a run in M1, so every page load starts a new one, as today. M3 passes it through `scene.restart({ run })`.
  - `get score()` and `get stats()` return the run's, so `BossContext`, `BeamContext` and the trace tool read them as before.
  - `create()` drops `this.stats = newFlightStats()`, `this.score = 0`, `this.scoreCounted = true`, `this.cannonLevel = 1`, `this.missileLevel = 0`. It keeps `this.addScore(0)` where it is (line 476), after `this.invulnerable` is set.
  - `addScore(points)`: `addPoints(this.run, points, { demo, invulnerable })`, then the high-score lines as today.
  - Every `this.cannonLevel` and `this.missileLevel` becomes `this.run.fighter.cannonLevel` / `.missileLevel`. `setLoadout` calls `setWeapons`. The demo's `this.missileLevel = 2` (line 1083) becomes `setWeapons` with the current cannon level.

**Where M2 and M3 attach, so they do not redesign it.** Not added now, because nothing would read them: `lives`, `continuesUsed`, `difficulty`, `loop` and `stageIndex` on `RunState`; `invulnerableSeconds` on `FighterState`; the life lost and the power lost in `hitOutcome`.

No saved keys.

**Tests.** `src/run-state.test.ts` (new): a new run is at 0 and counts; points add up; points in the demo or while invulnerable stop the run counting, and it never counts again. `src/fighter-state.test.ts`: a new fighter is cannon 1, missiles 0; `setWeapons` sets both.

**Done when.** `grep -n "private cannonLevel\|private missileLevel\|private scoreCounted" src/main.ts` prints nothing. Traces identical.

---

### Piece 5a. Pickups module, still one chip

**Today.** The chip's rules are spread over `src/rules.ts:6-58` (`chipOrder`, `nextChip`, `trackFull`, …), `src/restoration.ts:2` (`pickupRadius`), `src/drones/drone-wing-state.ts:44` (`chipBanksReserve`) and inline in the scene (`main.ts:722-758` fall and collect, `1537-1548` drop).

**Change.** The chip's sprite stays the holder of its position, visibility and kind (the trace tool hides it with `scene.chip.setVisible(false)`), so this piece moves rules, not state.

- `src/pickups.ts` (new) takes, unchanged: `chipOrder`, `ChipKind`, `chipTexture`, `chipKindOf`, `ChipLoadout`, `trackFull`, `loadoutComplete`, `nextChip` from `rules.ts`; `pickupRadius` from `restoration.ts`; `chipBanksReserve` from `drone-wing-state.ts`. It adds:
  ```ts
  export const chipRules = { fallSpeed: 68, driftSpeed: 20, exitY: 490, edgeMargin: 8, score: 50 };
  /** Where a chip dropped at (x, y) starts, and which way it drifts: kept on screen, towards the centre. */
  export function chipDrop(x: number, y: number): { x: number; y: number; drift: number };
  /** Moves a falling chip in place. */
  export function stepChip(chip: Point, drift: number, seconds: number): void;
  export const chipReached = (chip: Point, fighter: Point) => boolean;   // within pickupRadius + fighterPickupReach
  export const chipLeft = (chip: Point) => chip.y > chipRules.exitY;
  export type ChipEffect = "reserve" | "cannon" | "missile" | "drone" | "none";
  /** What collecting a chip of `kind` does at these levels. */
  export function chipEffect(kind: ChipKind, levels: { cannon: number; missiles: number; drones: number }): ChipEffect;
  ```
  `chipDrop` clamps x to `edgeMargin … playfieldWidth − edgeMargin` (8 to 352) and drifts +20 when the clamped x is left of centre, else −20. `chipEffect` is `"reserve"` when `chipBanksReserve(levels)`; else the kind's own effect, with `"none"` for a drone chip at four drones and for a cannon or missile chip at level 4.
- `src/fighter-state.ts`: `raiseWeapon(fighter, "cannon" | "missile")`, capped at `maxWeaponLevel`.
- `src/main.ts`: the collect block keeps its order (demo mark, `stats.chips++`, `addScore(chipRules.score)`, the pickup cue, the effect, `positionPods()`, the burst, hide), with the effect applied by a `switch` on `chipEffect(...)`: `"reserve"` → `wing.reserves++`; `"cannon"`/`"missile"` → `raiseWeapon`; `"drone"` → `wing.deploy`.
- Imports change in `src/main.ts`, `src/rules.test.ts` (its chip tests move to `src/pickups.test.ts` with their assertions unchanged), `src/drones/drone-wing-state.test.ts` (the reserve test moves too) and any tool that imports them (`grep -rn "chipOrder\|nextChip\|pickupRadius" src tools`).

**Tests.** `src/pickups.test.ts`: the moved tests; `chipDrop` at the left edge, the right edge and each side of centre; `stepChip` for one second; `chipReached` at the boundary distance of 30 px; `chipLeft` at 490 and 491; `chipEffect` for each kind at each boundary. The reserve case is roadmap phase 4's second scene check, now a unit test. (Its first, a patrol Warden counting at 0 HP, is already `src/handlers/patrol-handler.test.ts:41`.)

**Done when.** `main.ts` holds no chip number (68, 490, 50, 20, 8, 352). Traces identical.

---

### Piece 5b. Trace tool reads a list of chips

A tool-only PR, so 5c can show its change against an unchanged tool.

- `tools/trace/trace.mjs`: add `const chipsOf = (scene) => scene.chips ?? [scene.chip];`.
  - `recordFlight`: keep the `frame … chip` line for `chipsOf(scene)[0]` exactly as it is. After it, for each further chip that is visible, push `chip<n> <texture key>`.
  - `flySummary`: hide every chip: `for (const chip of chipsOf(scene)) chip.setVisible(false)`.

**Done when.** With `src/` untouched, a new recording is identical to the baseline, and `npm run trace -- summary` prints the same table.

---

### Piece 5c. Several chips at once *(a behaviour change; rule agreed by Edward, 2026-12-25)*

**Today.** One chip sprite. A second drop takes the falling chip's place (`nextChip`'s `falling` argument, M0's fix for defect 11). Only the carrier drops chips (`src/handlers/carrier-handler.ts:82`), so two at once is rare. *Measured while building it: today two overlap for at most 0.8 s, and only if one carrier goes down in the last 0.4 s or so before it leaves the screen, its chip is left alone, and the next goes down almost as it enters. Three or four cannot happen until something else drops chips.*

**Rule (Edward agreed, 2026-12-25).**

- Up to four chips fall at once. Each new drop takes the next kind in the cycle.
- A drop counts chips already falling as collected when it skips full tracks, so two falling chips never offer the same last level.
- A fifth drop takes the place of the lowest chip on screen and keeps that chip's kind (today's rule, kept for the overflow).
- Collection is unchanged: each chip is judged when it is touched.

**Change.**

- `src/pickups.ts`: `export const maxFallingChips = 4`; `nextChip(index, loadout, falling: readonly ChipKind[], replaced?: ChipKind)`: the loadout used for skipping is `loadout` plus one level for each kind in `falling`.
- `src/main.ts`: `chips: Phaser.GameObjects.Image[]`, four sprites made in `create()` where the one is made now; `get chip()` returns `this.chips[0]`; `chipDrifts: number[]`. The fall, draw, collect, hit-area and fly-in code loop over `chips`. `dropChip` uses the first hidden sprite, else the one with the greatest `y`.

**Tests.** `src/pickups.test.ts`: two drops in a row give two kinds; a drop with a cannon chip falling at cannon level 3 skips the cannon; the fifth drop keeps the replaced kind and leaves the cycle index alone.

**Traces.** A trace changes only from the first frame where a second chip drops while one is falling. Show that line in the PR. A new baseline needs Edward's OK.

**Done when.** Tests pass; every trace difference starts at a second drop; Edward has agreed the rule. No iPad check: today's route does not put two chips on screen in ordinary play (see Today above). It gets one when a stage has more chips to drop.

---

### Piece 6. Controller test page, then the action map

**What Edward found on the iPad (2026-12-25).** His 8BitDo Lite 2 has the Super Nintendo layout: B bottom, A right, Y left, X top. The game, the README and this plan's first draft all say cannon B, missiles Y, formation X. Played, in an ordered test after the boss's report:

| What the game listens for | Button that did it on his Lite 2 |
|---|---|
| Index 0: cannon, and Fly again | **A (right)** |
| Index 3: formation | **Y (left)** |
| Index 9: pause, and Fly again | Start (+) |

So the iPad numbers this controller by its printed letters, not by position. By the same pattern index 1 is B (bottom) and index 2 is X (top); neither was pressed in a test that would show it. The code assumed index 0 is the bottom button.

**Edward's decisions.**
- **Move the actions** so the labels become true: cannon on B (bottom), missiles on Y (left), formation on X (top). His hands relearn; the README stays as written.
- Do it **with this piece**, not as a separate fix.
- **A controller test mode** should exist (his idea). It comes first, because the second half needs what it reports.
- **0.1.0 waits** until the buttons and their names agree.

### Piece 6a. Controller test page

**Change.**
- `controller.html` (new) and `src/controller-page.ts` (new), on the pattern of `timeline.html` and `src/timeline-page.ts`; `vite.config.ts` gains the `controller` input beside `timeline`.
- `src/pad-report.ts` (new), with no DOM:
  ```ts
  export type PadReport = { id: string; mapping: string; pressed: number[]; axes: number[] };
  /** What a connected controller reports right now. Axes are rounded to two places. */
  export function padReport(pad: PadInput & { id: string; mapping: string }): PadReport;
  /** The text Edward pastes in chat: the id, the mapping, and each button he named with its number. */
  export function padReportText(id: string, mapping: string, named: Record<string, number>): string;
  ```
  *As built (2026-12-25):* `padReportText(pad, named)` takes `{ id, mapping, buttons, axes }` so the report also says how many buttons and axes the controller has, and `named` holds `null` for a skipped button. The guided pass's steps (`advancePass`, `skipStep`) live in the same module so they are tested without a browser.
- The page shows the controller's `id` and `mapping` strings, every button number with whether it is down, both sticks' values, and, beside each number, the action the game gives it today (cannon 0, missiles 2, formation 3, pause 9, d-pad 12 to 15).
- A short guided pass: "Press the **bottom** face button", then right, left, top, L, R, Start. It records the number that goes down for each and shows the table. **Copy report** copies `padReportText(...)`.
- With no controller it says so and how to wake one (press any button). The page's strings sit together at the top of `controller-page.ts`. Text contrast and focus follow WCAG 2.2 AA; every control is a real button.
- `README.md`: a link to the page in the playtest section.

**Tests.** `src/pad-report.test.ts`: pressed numbers from a fake pad; no buttons; axes rounded; the report text for a named set.

**Done when.** Headless, with a fake `navigator.getGamepads`: the page lists the id and the pressed numbers, and the guided pass fills its table. Then Edward opens the page from a link, does the pass, and pastes the report. The smoke test still passes.

### Piece 6b. Pad and keyboard action map, with the actions moved

**As built (2026-12-25), where it differs from the text below.** `actionMap.pad` holds numbers by position only; `padButtons(id, action)` swaps the face buttons (0 with 1, 2 with 3) for a controller numbered by letters. `keyMap` and `flyAgainButtons` are gone rather than derived. The controller test page takes its "game uses it for" column from the same map (`gameActionNames`).

**Settled from 6a's report (2026-12-25).** On Edward's iPad the Lite 2 reports `id: Pro Controller Extended Gamepad`, `mapping: standard`, 17 buttons and 4 axes, with bottom 1, right 0, left 3, top 2 and Start 9: numbered by letters, as inferred. The `mapping` string says `standard` all the same, so it cannot tell the layouts apart; the `id` can. **Edward's choice: by name, automatically.** No saved switch.
- `src/actions.ts` also exports `const letterNumberedPadIds = ["Pro Controller Extended Gamepad"] as const` and `padLayout(id: string | undefined): "position" | "letters"`, which returns `"letters"` only for an exact match and `"position"` for anything else, a missing id included.
- `padHolds(pad, action)` takes `PadInput & { id?: string }` and reads the action's numbers from the layout `padLayout(pad.id)` gives. The traces' fake controller has no such id, so it stays by position.
- The match is exact on purpose: a controller whose id only contains "Pro Controller" (as a desktop browser may report one) is not assumed to be numbered by letters. Only this one device and browser has been measured.
- Tests add: `padLayout` for the exact id, a near miss, an empty string and `undefined`.
- **L and R do not reach the page on his iPad.** Pressing them moved Safari's focus highlight and made Safari go back or change tab, and no row in the test page's live readings changed. Piece 8's shoulder controls cannot be built as answered; see piece 8 and Still to ask.

**What is already decided.** Actions are named by position, and there are two layouts:

| Action | Position | Numbered by position | Numbered by letters (his Lite 2) |
|---|---|---|---|
| Cannon, Fly again | bottom (B) | 0 | 1 |
| Missiles | left (Y) | 2 | 3 |
| Formation | top (X) | 3 | 2 |
| Pause, Fly again | Start | 9 | 9 |

The by-position layout is the default, so the traces, which fly a fake controller on buttons 0 and 2, stay identical. On Edward's iPad the three face actions move; that is the intended change.

**Today.** Controller buttons are bare numbers: Start 9 and X 3 (`main.ts:515, 518`), B 0 (`:882`), Y 2 (`:931`), the debrief's `[0, 9]` (`src/fly-again.ts:7`) and the d-pad (`src/steering.ts:11`). The keys are a table in `src/keyboard.ts:3-15`. No test names a button.

**Change.**

- `src/actions.ts` (new):
  ```ts
  export const actionMap = {
    up:        { pad: [12], keys: ["ArrowUp", "KeyW"] },
    down:      { pad: [13], keys: ["ArrowDown", "KeyS"] },
    left:      { pad: [14], keys: ["ArrowLeft", "KeyA"] },
    right:     { pad: [15], keys: ["ArrowRight", "KeyD"] },
    cannon:    { pad: [0],  keys: ["KeyZ", "KeyJ", "Space"] },   // bottom face button, by position
    missiles:  { pad: [2],  keys: ["KeyX", "KeyK"] },            // left
    formation: { pad: [3],  keys: ["KeyC", "KeyL"] },            // top
    pause:     { pad: [9],  keys: ["KeyP", "Escape"] },          // Start
    controls:  { pad: [],   keys: ["KeyH"] },
    flyAgain:  { pad: [0, 9], keys: [] },                        // Enter follows the focused link itself
  } as const;
  export type Action = keyof typeof actionMap;
  /** Whether the controller holds any button of `action`. No controller holds nothing. */
  export function padHolds(pad: PadInput | null | undefined, action: Action): boolean;
  /** A press that was not down on the frame before. */
  export const freshPress = (held: boolean, wasHeld: boolean) => held && !wasHeld;
  ```
  `PadInput` moves here from `src/steering.ts:27`, which imports it back.
- `src/keyboard.ts`: `keyMap` is built from `actionMap` (each action's `keys`). `keyRole`, `keyboardInput` and `keyBelongsToPage` keep their signatures, so `keyboard.test.ts` passes untouched.
- `src/steering.ts`: the `dpad` table goes; `padDirection` asks `padHolds(pad, "left")` and so on.
- `src/fly-again.ts`: `flyAgainButtons` is `actionMap.flyAgain.pad`.
- `src/main.ts`: lines 515, 518, 882, 931 and 1021 use `padHolds(pad, …)`. The held-last-frame fields (`startWasHeld`, `formationHeld`, `flyAgainHeld`) and their starting values stay.

Reserved for M3, not added now: menu up, down, confirm and back.

**Tests.** `src/actions.test.ts`: for each of the 17 standard buttons alone, exactly the expected actions are held, in each of the two layouts (this pins the bottom, left and top buttons, Start and the d-pad); no controller, and a controller with a short `buttons` array, hold nothing; no key appears under two actions; `freshPress` in its four cases.

**Done when.** `grep -n "buttons\[" src/*.ts` shows only `src/actions.ts`. Traces identical (the `input` trace flies the pad and the keys).

---

### Piece 7. One save module

**Today.** Three keys, read in five files:

| Key | Type | Default | Read or written in |
|---|---|---|---|
| `surrender.highScore.v1` | text of a whole number above 0 | 0 | `src/high-score.ts`, through `browserStorage()` in `main.ts:128` |
| `shmup.tuning` | JSON of `Tuning` | `defaultTuning`; bad values fall back or clamp | `src/tune-panel.ts:125-148`, `src/timeline-page.ts:12` |
| `shmup.muted` | `"true"` or `"false"` | not muted | `src/impact.ts:272, 326` |

**Change.** The key names stay as they are (Edward's answer). Nothing is migrated.

- `src/save.ts` (new):
  ```ts
  export const saveKeys = { highScore: "surrender.highScore.v1", tuning: "shmup.tuning", muted: "shmup.muted" } as const;
  export type SaveStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
  /** Local storage, or nothing where the browser blocks it. */
  export function browserStorage(): SaveStorage | undefined;
  export function readSaved(storage: SaveStorage | undefined, key: string): string | null;    // null when missing or blocked
  export function writeSaved(storage: SaveStorage | undefined, key: string, text: string): boolean;
  export function removeSaved(storage: SaveStorage | undefined, key: string): boolean;
  ```
- `src/high-score.ts`: uses `readSaved`/`writeSaved`; `highScoreKey` stays exported as `saveKeys.highScore`.
- `src/tuning.ts:82`: `tuningStorageKey = saveKeys.tuning`.
- `src/tune-panel.ts:125-148`, `src/timeline-page.ts:12`, `src/impact.ts:272, 326`: use the three functions.
- `src/main.ts:128-134`: `browserStorage` moves out.

M2 and M3 add their own keys to `saveKeys` (settings, scores by difficulty) as `surrender.<name>.v1`.

**Tests.** `src/save.test.ts`: a round trip on a fake storage; no storage gives null and false; a storage whose calls throw gives null and false; the three key names are pinned, so a rename is a deliberate failing test. `high-score.test.ts` and `tune-panel.test.ts` pass untouched.

**Done when.** `grep -rn "localStorage" src` shows only `src/save.ts`. Traces identical.

---

### Piece 8. Fairness trials in the Tune panel (decision 8)

Needs pieces 2, 3 and 6. Everything here sits behind `?tune` at defaults that match today, so normal play and the traces do not move. Edward chooses by feel in M2.

**Controls** (Edward's answer; the keys and the numbers are the agent's *proposal*):

| Trial | Lite 2 | Keyboard | What it does |
|---|---|---|---|
| Hold to slow | hold A, the right face button | hold Shift | flies at 50% while held |
| Three gears | tap A | tap E | steps middle, high, low and round again: 210, 280, 140 px/s |

**Why not L and R** (his first answer). On the controller test page L and R never showed as down; Safari took them for itself (the focus highlight moved, and it went back or changed tab). Not tried: whether the same happens during a flight or in full screen. So Edward chose the right face button for both modes (2026-12-25), which piece 6b frees. Its number by position is 1; `src/actions.ts` gives the by-letter number.

**Change.**

- `src/fighter-tuning.ts` (new), on the pattern of `src/enemy-tuning.ts`:
  ```ts
  export const fighterRules = { shotRadius: 16, speedControl: 0, slowShare: 0.5, gearLow: 140, gearHigh: 280 };
  export const fighterParams: SliderParam[] = [
    sliderParam("shotRadius", "Enemy shots hit within", "Fairness", 16, 2, 16, 1, "px"),
    sliderParam("speedControl", "Speed control: 0 off, 1 gears, 2 hold to slow", "Speed", 0, 0, 2, 1),
    sliderParam("slow", "Speed while slow is held", "Speed", 50, 25, 90, 5, "%"),
    sliderParam("gearLow", "Low gear", "Speed", 140, 90, 200, 10, "px/s"),
    sliderParam("gearHigh", "High gear", "Speed", 280, 220, 360, 10, "px/s"),
  ];
  export const defaultFighterValues = () => sliderDefaults(fighterParams);
  export function applyFighterValues(values: SliderValues): void;
  export const changedFighterParams = (values: SliderValues) => changedSliders(fighterParams, values);
  ```
- `src/tuning.ts`: `Tuning.fighter: SliderValues`; `defaultTuning.fighter`; `readTuning` reads it with `readGroup` against the sliders' limits; `tuningSummary` lists changed values as `Fighter: <label>: <value> (default <value>)`.
  - **Saved key:** the `fighter` object inside the `shmup.tuning` JSON. Missing means defaults, so tuning saved before this still loads.
- `src/tune-panel.ts`: a folded "Fighter" section built like `weaponSection`; `FighterChanges.fighter(values)`.
- `src/speed-control.ts` (new):
  ```ts
  export const middleGear = 1;
  export const nextGear = (gear: number) => (gear + 1) % 3;   // one button, so it wraps: 1, 2, 0
  export function fighterSpeed(mode: number, gear: number, slowHeld: boolean, rules = fighterRules): number;
  ```
  Mode 0 gives `flightSpeed`; mode 1 gives `[gearLow, flightSpeed, gearHigh][gear]`; mode 2 gives `flightSpeed × slowShare` while held.
- `src/actions.ts`: `slow: { pad: [1], keys: ["ShiftLeft", "ShiftRight"] }`, `gear: { pad: [1], keys: ["KeyE"] }`. The two share a button because the two modes never run together.
- `src/steering.ts`: `moveShip(at, direction, seconds, limits, speed = flightSpeed)`.
- `src/main.ts`: `applyFighterValues(tuning.fighter)` at load in tune mode, beside `applyWeaponValues`; the shot test and the overlay's shot circle use `fighterRules.shotRadius`; `steerShip` passes `fighterSpeed(...)` (the demo keeps the default); gear presses are read once a frame in `update()` next to the formation button, not while paused; a gear change shows `SPEED 1 OF 3` on the arcade display's notice line for one second (the fly-in notices win).

**Tests.** `src/fighter-tuning.test.ts`: every default equals its rule; values clamp; a changed value appears in the summary. `src/speed-control.test.ts`: gears step middle, high, low and round again; each mode's speed. `src/steering.test.ts`: `moveShip` at a given speed. `src/actions.test.ts`: the new buttons.

**Done when.** Traces identical. Headless with `?tune`: at radius 8 the cyan circle in "Show hit areas" is half the size, and a weaving fighter in the Switchyard and Crown Gate takes fewer hits. *(Corrected 2026-12-25: this said a parked fighter in Neon Port. Most enemy fire is aimed at the fighter's centre, so parking hides the difference: 24 hits in 60 s at 16 px, 23 at 8 px.)* Then Edward's trial on the iPad, from links given with the PR.

---

### Piece 9. Fixed 1/60 s step, merged as the default (decision 4)

Edward's answer: no link option. The live build changes, he judges by playing, and the change is reverted if it feels wrong. So this piece is one PR with nothing else in it, it goes last, and nothing is built on it until he has given his verdict.

**Today.** `update()` cuts each frame's time into slices of up to 50 ms, at most three (`simSlices`, `src/rules.ts:91-100`; `main.ts:539-554`). At 60 fps a slice is about 16.7 ms; at 40 fps it is 25 ms. The traces step at exactly 1/60 s, so the live game never runs the arithmetic they check.

**Before the PR merges.** Edward takes a frame-meter reading on the build as it is, because the old timing is gone afterwards: [Neon Port with the frame meter](https://funkatron.github.io/Shmup/?tune&loadout=max&encounter=port). He notes the worst second it shows in a busy pass, and the commit on screen. The log records both.

**Change.**

- `src/rules.ts`: `simSlices` and its two constants are replaced by
  ```ts
  export const simStepMs = 1000 / 60;
  const maxSimSteps = 9;   // 150 ms: the most the game simulated in one frame before (3 × 50 ms)
  const stepSnapMs = 1;
  /** How many fixed steps this frame runs, and the time carried to the next frame. */
  export function fixedSteps(deltaMs: number, remainderMs = 0): { steps: number; remainderMs: number };
  ```
  1. `pending = remainderMs + deltaMs`; `steps = floor(pending / simStepMs)`; `left = pending − steps × simStepMs`.
  2. If `simStepMs − left ≤ stepSnapMs`: one more step, `left = 0`. Else if `left ≤ stepSnapMs`: `left = 0`.
  3. If `steps > maxSimSteps`: carry the extra steps' time in `left` and run `maxSimSteps`, as the slices carried it.

  The snap is there for the iPad. Safari, as far as the agent knows and not measured here, reports frame times rounded to a millisecond (16, 17, 17, …). Without the snap the game would run no step on some frames and two on others, which shows as judder in a scrolling game. Edward's verdict is what confirms it.
- `src/main.ts:539-554`: `const stepped = fixedSteps(delta, this.simRemainder)`; `this.simRemainder = stepped.remainderMs`; then `advance(simStepMs)` `stepped.steps` times, stopping if `cleared`, adding `simStepMs` to `simulatedMs` each time.

Phaser's frame smoothing is left on. Graphics drawn inside `advance()` are redrawn on every step, as today. Below 60 fps that is more steps a frame than now, which is the cost the frame reading watches for.

**Tests.** `src/rules.test.ts`, the accumulator's own unit test (the traces bypass `update()`), in place of the `simSlices` tests:
- 16.667 ms gives one step and nothing carried;
- 600 frames alternating 16 and 17 ms give one step every frame;
- 8.333 ms frames give 0, 1, 0, 1;
- 25 ms frames give 1, 2, 1, 2, and over 600 frames the simulated time is within one step of the real time;
- 33.333 ms gives two;
- 1,000 ms gives nine and carries the rest;
- 0 ms gives none; the carried time is never negative.

**After the merge.** Edward plays the same link and gives a verdict and the meter's worst second.

| What he finds | What happens |
|---|---|
| Feels right, and the worst second is no more than 3 fps below the reading before (*proposal*) | It stays. M1's exit check is met. |
| The frame rate is worse | Revert the PR. The cause is the Graphics redrawn inside `advance()` on each extra step. Write a short plan to draw them once a frame, then try again. |
| It feels worse at the same frame rate | Revert the PR and report. Nothing is adopted. |

**Done when.** `grep -rn "simSlices" src` prints nothing, traces identical, the headless flight shows `untilBoss` falling by a whole number of sixtieths every frame, and the log holds both iPad readings and his verdict.

---

## M1 exit check

- All 15 traces identical to the baseline for every piece except 5c (and 3, if a graze is accepted), each difference shown and agreed.
- The accumulator has its unit test, and the log holds an iPad frame-meter reading in Neon Port before and after, with Edward's verdict on the fixed step.
- The smoke test runs in CI before every deploy.
- Roadmap phase 4's two scene checks exist as unit tests.
- Edward has tried the hit-radius slider and both speed controls on the iPad. Choosing between them is M2.

## Risks, and what to check first

| Risk | First check |
|---|---|
| A refactor changes play in a way no trace flies (the demo beyond 40 s, the pause panel, the debrief). | The headless flight in ground rule 6, plus the debrief after the [boss](https://funkatron.github.io/Shmup/?loadout=max&encounter=boss) for pieces 1, 4 and 6. |
| The trace tool breaks on a renamed scene member and reports page errors, not a diff. | Ground rule 4's list. A recording that ends in `errors [...]` is a failed recording, not a difference. |
| Piece 4's getters miss a write to `score` or `stats` somewhere. | `npm run typecheck`: a getter without a setter makes any assignment an error. |
| The fixed step judders or costs frames on the iPad. | The reading before and after in piece 9. The PR holds nothing else, so the revert is one commit. |
| A cue's sound draws random numbers, so one cue more or less could shift explosion debris in a trace. | Piece 1 keeps the number and order of cues exactly; the trace compare would show it. |
| Saved tuning from before piece 8 fails to load. | The `readTuning` test with no `fighter` field. |

## Edward's answers (2026-12-25)

| # | Question | Answer |
|---|---|---|
| 1 | How to try the fixed step | Merge it as the default. Judge by playing; revert if it feels wrong. *(Not the proposed option, which was a link.)* |
| 2 | Speed trial controls | R holds to slow. In gears mode, L shifts down and R shifts up. |
| 3 | Saved key names | Keep all three as they are. |
| 4 | Browser smoke test in CI | Yes, as the first piece. |

## Still to ask

Nothing open for M1. Edward's two later answers (2026-12-25): the speed trial uses the right face button for both modes, in place of L and R (piece 8); up to four chips fall at once (piece 5c).
