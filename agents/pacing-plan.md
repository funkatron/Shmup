# Pacing plan: fewer enemies at once, and an entrance for every heavy

Issue [#203](https://github.com/funkatron/Shmup/issues/203). Written 2026-12-28. **Status: waiting for Edward's go-ahead.**

## What Edward asked for

- "Sometimes there are just so many enemies on the screen at one time. Especially as you get further into the level."
- "Getting their moment is important to me ... sometimes you kind of don't even notice when those things open up underneath you because there's so much stuff going on."
- "The key is going to be spacing things out more."

His answers on 2026-12-28:

| Question | His answer |
|---|---|
| What happens to small enemies when a heavy enters? | **Thin out:** nothing new launches, ships already flying stay and finish. |
| Which enemies are heavies? | **Patrol Warden and Reaper.** Not the frigate, not the carrier. |
| Route length? | **Keep it** (44 passes, 7:20). |
| Ground enemies? | **The next job**, not this one. |

## The cause

`passRoster` in `src/encounters.ts` returns `fullRoster` for every pass after the opening and after the valley's first passes. Run `npm run timeline` to see it: from pass 9 on, almost every pass sends 20 scouts, the raider, the carrier, the frigate and the strikers, and from pass 24 the stalkers too. Nothing looks at what is still flying.

## Targets

Measured by piece 1's new columns, simulated, at weapon levels 1, 2 and 4:

1. **Four or more kinds of enemy on screen: 0% of the time** in every district at every level. Today: up to 82%.
2. **When a patrol Warden's doors open, at most 6 other ships are on screen** at level 1. Today: 11 in the Switchyard, 17 in Arc Reactor.
3. **Never two heavies on screen together** (patrol Wardens and Reapers; twin Reapers count as one entrance).

**Done when** Edward, on the iPad, notices every Warden opening beneath him at any weapon level.

## Rules that do not change

- The route: `src/meridian.ts` (44 passes of 10 s, the districts, which passes have a patrol Warden, the curtain gates).
- Every enemy's own behaviour, speed, HP and shots.
- The Warden's fear (`src/warden-fear.ts`) and its hangar (`src/patrol-hangar.ts`).
- The demo, which keeps `fullRoster` (`FlightScene.roster()` in `src/main.ts`).
- The last pass's two carriers (`stepLastCarriers`) and the retreat before the Super Warden.

## Four pieces, one pull request each

Follow AGENTS.md for every piece: branch from `main`, log entry in `agents/log.md` in the same PR, checks, review by a separate smaller agent for pieces 2 and 3, merge when `verify` is green, confirm the deploy.

---

### Piece 1 · Measure crowding (no change to the game)

**Why first:** the numbers in #203 came from a one-off script. The targets need a command anyone can rerun.

**Files**

- `src/main.ts`: add a public method to `FlightScene`:
  ```ts
  /** For tools/trace: what is flying now. Roof guns are counted apart; they do not fly. */
  crowdSample(): { ships: number; kinds: number; heavies: number; roofGuns: number }
  ```
  - Loop over `this.actors`, keep those with `actor.visible`.
  - `const owner = this.ownerOf(actor)`.
  - `owner === this.bastionHandler` → `roofGuns++`, and do not count it as a ship or a kind.
  - Otherwise `ships++`, and add `owner` to a `Set`; `kinds` is the set's size.
  - `heavies`: 1 if `this.patrolHandler.sprite.visible && this.patrolHandler.hp > 0`, plus the number of Reapers that are visible (`this.reaperHandler.reapers`, sprite visible). Read `src/handlers/reaper-handler.ts` for the exact field names.
- `tools/trace/summary.ts`:
  - Add to `FrameSample`: `ships: number; kinds: number; heavies: number; shipsAtHeavyArrival?: number`.
  - Add to `RunSummary`: `peakShips: number; crowdedShare: number` (share of samples with `kinds >= 4`), `twoHeavies: boolean` (any sample with `heavies >= 2`; twin Reapers arriving together count as 2 here, so piece 3's test for them is separate), and `shipsAtArrival: number[]` (for each `Fight`, `ships` minus the heavy itself in the frame it arrived).
  - Print three new columns in `formatSummary`: "4+ kinds", "Most ships", "Ships when the Warden arrives".
- `tools/trace/trace.mjs`: where it builds each `FrameSample` from the scene (search for `hitsTaken`), also read `scene.crowdSample()`.
- `tools/trace/summary.test.ts`: tests for the three new numbers from hand-made samples.

**Tests and checks**

- `npm test`, `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build`, `npm run smoke`.
- `npm run trace -- record before` on `main`, `npm run trace -- record after` on the branch, `npm run trace -- compare before after`: **every trace identical** (this piece only reads).
- `npm run trace -- summary`: paste the table into the log as the baseline. It should be close to #203's table (that was commit `0a13e59`).

**Done when** the summary prints the three columns and the traces are identical.

---

### Piece 2 · Themed passes (the main change)

**What:** each pass sends one to three kinds, written by hand, in place of "everything after the opening".

**The table.** S = light scouts (6), SS = full scouts (20), R = raider, C = carrier, F = frigate, K = strikers, T = stalkers, G = roof guns. "Warden" and "Reaper" rows launch nothing else.

| Pass | Time | District | Sends | Why |
|---|---|---|---|---|
| 0 | 0:00 | Neon Port | S | warm-up |
| 1 | 0:10 | | S | |
| 2 | 0:20 | | C | carrier alone, its introduction |
| 3 | 0:30 | | S, C | |
| 4 | 0:40 | | R | raider alone |
| 5 | 0:50 | | S, R | |
| 6 | 1:00 | | F | frigate alone |
| 7 | 1:10 | | S, F | |
| 8 | 1:20 | | K | strikers alone |
| 9 | 1:30 | | K, R | |
| 10 | 1:40 | | SS | first big scout pass |
| 11 | 1:50 | | S | breather before the Warden |
| 12 | 2:00 | Switchyard | **Warden** | |
| 13 | 2:10 | | S, R | |
| 14 | 2:20 | | C, K | |
| 15 | 2:30 | | S | breather |
| 16 | 2:40 | | **Warden** | |
| 17 | 2:50 | | S, F | |
| 18 | 3:00 | | SS | |
| 19 | 3:10 | | R, K | |
| 20 | 3:20 | Lower Valley | nothing | the descent, as now |
| 21 | 3:30 | | **Reaper** | alone; today it comes over light scouts |
| 22 | 3:40 | | S | |
| 23 | 3:50 | | T | stalkers alone |
| 24 | 4:00 | | G, S | roof guns (2 towers) |
| 25 | 4:10 | | G, T | |
| 26 | 4:20 | | G, F | |
| 27 | 4:30 | | S | breather |
| 28 | 4:40 | Arc Reactor | **Warden** | |
| 29 | 4:50 | | K, T | |
| 30 | 5:00 | | SS, C | |
| 31 | 5:10 | | S | breather |
| 32 | 5:20 | | **Warden** | |
| 33 | 5:30 | | F, R | |
| 34 | 5:40 | | SS, K | |
| 35 | 5:50 | | T, C | |
| 36 | 6:00 | Crown Gate | **Warden** | |
| 37 | 6:10 | | SS, R, K | three kinds: the hardest stretch |
| 38 | 6:20 | | F, T, C | |
| 39 | 6:30 | | S | breather |
| 40 | 6:40 | | **Warden** | |
| 41 | 6:50 | | **two Reapers** | alone |
| 42 | 7:00 | | SS, K, T | |
| 43 | 7:10 | | R, C | the two last carriers fly, as now |

This table is a first draft for Edward to fly and change. It is the thing to tune.

**Files**

- `src/encounters.ts`
  - Add `import { districts, districtOrder } from "./meridian"` (check the export names there).
  - Add `const send = (kinds: string): Roster` that builds a `Roster` from a short code, so the table reads like the one above. For example `send("S R")` gives `{ ...quiet, scouts: "light", raider: true }`. Codes: `S`, `SS`, `R`, `C`, `F`, `K`, `T`, `G`. Unknown code: throw.
  - Add `export const passScript: Record<DistrictId, readonly Roster[]>`, one array per district in pass order, from the table. A Warden or Reaper row is `quiet`.
  - Rewrite `passRoster(pass: number): Roster`: find the district and the index inside it (walk `districtOrder`, subtracting `districts[id].passes.length`), return `passScript[id][index] ?? quiet`.
  - Delete `Joins`, `defaultJoins`, `openingLength`, `valleyReturnLength`.
  - `reaperTime()`: no argument, returns `valleyStart + passSeconds` (pass 21, as the default was).
  - `reaperArrivals()`: no argument.
  - Add a test-only export `scriptProblems(): string[]` that returns a message for each of: a district whose script length differs from its number of passes; a pass with more than 3 kinds; a pass where `route[pass].patrol` is true and the roster is not `quiet`; stalkers or roof guns before the valley.
- **Remove the join sliders.** They set "the pass each type joins", which a hand-written table replaces. Edward used them once, on 2026-12-18. Run `grep -rn "joins\|Joins" src tools scripts` and remove every use. Today that touches: `src/tuning.ts` (`Tuning.joins`, `joinLimits`, `joinNames`, the `joins` line of the reader, the changed-values text), `src/tune-panel.ts` (the two slider groups and `valleyJoinKeys`), `src/timeline.ts`, `src/main.ts` (two calls), `src/frame-meter.ts`, `src/bomb.ts`, `src/super-warden.ts`, `scripts/build-tools.mjs`, `tools/enemy-behavior/tune-import*`, and their tests. A saved `joins` object in `localStorage` under `shmup.tuning` must be ignored without an error: add a test in `src/tuning.test.ts` that reads `{"joins":{"raider":9}}` and gets the default tuning.
- `src/timeline.ts`: `passRoster(pass)`; in the Notes column add `breather` nowhere (the table shows it by its enemies). No other change.
- `src/main.ts`: `roster()` calls `passRoster(pass)`; `reaperArrivals()` without arguments.

**Careful**

- `src/handlers/scout-handler.ts` hides every scout whose set is not the pass's set, every frame. So a roster must stay the same for the whole pass. This piece does that already (one roster per pass). Piece 3 must keep to it.
- Stalkers and strikers ask the roster only when their own wave launches (`squadron: () => ...`, `wave: () => ...`). Read both handlers to see how often that is, and note in the log how many launches a pass of `K` or `T` really gives.
- The frigate does not arrive on a pass with a patrol Warden (`!section.patrol` in `main.ts`). Leave that as it is.

**Tests**

- `src/encounters.test.ts`: `scriptProblems()` is empty; `passRoster(12)` is `quiet`; `passRoster(21)` is `quiet`; `passRoster(2)` has only the carrier; the route has exactly 6 Warden passes; no pass has more than 3 kinds.
- `src/timeline.test.ts`: update the expected rows.
- All checks of piece 1. The traces **will** differ. Record `before` and `after` anyway and say in the log which differ.

**Measure:** `npm run trace -- summary`, paste the table beside piece 1's baseline. Targets 1 and 2 should be met or close. If a district misses target 1, thin that district's passes in the table, do not add a rule.

**Playtest links for Edward** (in the reply and the log):

- [Whole route](https://funkatron.github.io/Shmup/)
- [Switchyard](https://funkatron.github.io/Shmup/?encounter=yard), [Arc Reactor](https://funkatron.github.io/Shmup/?encounter=reactor), [Crown Gate](https://funkatron.github.io/Shmup/?encounter=crown)

**Done when** the checks pass, the summary is in the log, and Edward has links.

---

### Piece 3 · Two rules for what the table cannot see

The table spaces enemies out for a pilot who shoots well. Two things still go wrong for one who does not: old waves pile up, and a Warden that survives meets the next heavy.

**New file `src/pacing.ts`** (pure, no Phaser):

```ts
export const pacingRules = {
  /** A pass sends nothing new if this many ships are still flying as it begins. */
  crowdLimit: 12,
  /** A Reaper waits this long for a patrol Warden to go, then the Warden leaves. */
  heavyWaitSeconds: 12,
};
export type Crowd = { ships: number; heavies: number };

/** The roster a pass really sends: the script's, or nothing when the sky is still full. */
export function heldRoster(script: Roster, crowd: Crowd, rules = pacingRules): Roster
// returns `quiet` when crowd.ships >= rules.crowdLimit, else `script`

/** Whether a Reaper due at `due` may arrive at `elapsed` with a Warden flying or not. */
export function reaperMayArrive(due: number, elapsed: number, wardenFlying: boolean, rules = pacingRules): boolean
// true when !wardenFlying, or elapsed >= due + rules.heavyWaitSeconds

/** Whether the Warden should break off for a waiting Reaper. */
export function wardenYields(due: number, elapsed: number, wardenFlying: boolean, rules = pacingRules): boolean
// true when wardenFlying && elapsed >= due + rules.heavyWaitSeconds
```

Export `quiet` from `src/encounters.ts` for it.

**Rule A: a pass that waits.** In `src/main.ts`:

- Add a field `private passRoster: Roster = quiet`.
- In `advance`, where `newWave` is computed (search for `const newWave =`), when `newWave` is true set `this.passRoster = heldRoster(passRoster(pass), this.crowdSample())`. Also set it in `init`/`create` for the first pass.
- `roster()` returns `this.demo ? fullRoster : this.passRoster`.
- The roster is fixed for the whole pass, which the scouts need (see piece 2, Careful).
- A held pass still opens a Warden's hangar: that is driven by `section.patrol`, not by the roster.
- `crowdLimit: 12` is a starting guess. A full scout pass is 20 ships, so a pilot who shot none of them gets one quiet pass.

**Rule B: one heavy at a time.**

- Wardens already wait for each other (`hangarLaunching` in `main.ts`).
- Reapers: in `src/handlers/reaper-handler.ts`, `step` spawns a Reaper when `frame.elapsed >= reaper.arrives`. Add `wardenFlying: boolean` to its frame type and spawn only when `reaperMayArrive(reaper.arrives, frame.elapsed, frame.wardenFlying)`. `main.ts` passes `this.patrolHandler.sprite.visible && this.patrolHandler.hp > 0`.
- In `main.ts`, before stepping the Reapers: if any Reaper is due and not spawned and `wardenYields(...)`, call `this.patrolHandler.leave()` (it exists: the Warden holds fire and flies off, and can still be shot down). Then the Reaper arrives on the next frame in which the Warden's sprite is hidden. Add a method to the Reaper handler to ask for the earliest unspawned arrival time rather than reading its fields from the scene.
- This matters at pass 40 to 41 in Crown Gate (Warden at 6:40, two Reapers at 6:50), and at 3:30 if the Switchyard's Warden were still out (it already leaves at the valley).
- The other way round (a Warden due while a Reaper flies): keep the hangar shut. Where `hangarLaunching` is set, also require that no Reaper is visible.

**Tune sliders.** Add a group "Pacing" to the Tune panel with `crowdLimit` (4 to 30, step 1) and `heavyWaitSeconds` (0 to 30, step 1), following how `src/sound-levels.ts` builds its group with `sliderParam`, saved under `pacing` in `shmup.tuning`.

**Tests**

- `src/pacing.test.ts`: each function at, below and above its limit.
- Reaper handler test: with `wardenFlying: true` a due Reaper does not spawn; after the wait it does once the Warden is gone.
- A scene-free test that a held pass returns `quiet` and the next pass returns its script.
- All checks. Traces differ where a pass is held (level 1 flights). Say which.

**Measure:** the summary again. Target 3 must hold: add a check in `tools/trace/summary.ts` that prints "two heavies" for a flight where a patrol Warden and a Reaper were on screen together.

**Done when** all three targets hold in the summary at all three weapon levels, or the log says which one misses and by how much.

---

### Piece 4 · Edward flies it, then the table is tuned

1. Give him the links of piece 2.
2. Ask, as multiple choice: which district still feels crowded; which feels empty; did he notice each Warden open; is the Reaper alone better.
3. Change only `passScript` and `pacingRules` from his answers. One PR.
4. Record his words in `agents/log.md`. Close #203 when he says the Wardens get their moment, or list what is left.

## After this plan

- **Ground enemies** (turrets and tanks at the sides): the next job. It fills the breathers with something that does not crowd the sky.
- **Cloaked Reapers** ([#200](https://github.com/funkatron/Shmup/issues/200)): fits the Reaper's empty pass well.
- **Adaptive difficulty like Zanac's:** rule A is its seed. Later the script could send more to a pilot who clears the screen fast.

## Choices the agent made that Edward can overrule

| Choice | Why | The alternative |
|---|---|---|
| The join sliders in Tune go away. | A hand-written table replaces "the pass each type joins". | Keep them for Neon Port only. |
| A crowded pass is skipped, not delayed. | The pass clock also drives the scenery and the Wardens' hangars, so a delay would shift everything. | A real delay, at a much larger cost. |
| In Crown Gate, a Warden that is still alive 12 s after the two Reapers are due flies off. | He asked that heavies never share the screen. | Move the Reapers or the Warden to another pass. |
| The frigate keeps its own pass in Neon Port but gets no hush before it. | He did not count it as a heavy. | |
