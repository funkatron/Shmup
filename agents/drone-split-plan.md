# Plan: move the drones out of `main.ts`

Status: **steps 1–4 done** (PRs #118–#120 and the step 4 docs PR). Step 5 is next. The plan was approved by Edward (2026-12-18), with Defensive auto-fire added. Phase 6 of the [roadmap](roadmap.md), first area. Revised the same
day to add Edward's new Defensive formation (step 5), which lands in the modules this split creates.

## Goal

Move the drones' state and behaviour out of `FlightScene` into three modules, with behaviour
unchanged at every step, so each drone behaviour can be tested without the scene. Edward's drone
ideas come after this series and should land in these modules, not in `main.ts`.

Today the drones live in about 330 lines of `src/main.ts`:

- **Fields:** `formation`, `formationHeld`, `formationInk`, `formationDrawn`,
  `formationShowSeconds`, `formationDroneCount`, `drones`, `reserves`, `droneLocks`, `orbit`,
  `shipHistory`, `historyTime`, `droneScanTime`, `scanDrones`, `droneBeams` and
  `droneVolleyCooldown`.
- **Methods:** `drawFormationHud`, `cycleFormation`, `fireDroneVolley`, `fireBeam`,
  `updateDroneBeams`, `deployDrone`, `damageDrone`, `updateDrones`, and the drone parts of
  `setLoadout`.
- **Reads elsewhere:** drawn locks in `drawLocks`, hit areas in `drawHitAreas`, shot interception
  in the enemy shot loop, chip pickup and reserves in `advance`, the pause panel, the tuning
  summary, the demo, `invalidateTarget`, the valley fly-in and handoff, and the restarts in
  `create` and `clearSky`.

The pure rules are already out of the scene: `src/drone-wing.ts` (slots, steering, touch),
`src/drone-fire.ts` (volley clock, beam flight) and `src/formation-hud.ts` (names, icons, strip
layout). This plan moves the **state and the frame steps** that use them.

## Out of scope

- Any change to gameplay, tuning, art or sound. Every step must leave all seeded traces identical.
- The missiles, radar, cannon pods and the lock overlay as a whole. They are the next area, "the
  fighter's weapons". `drawLocks` keeps drawing the drone lock ellipses, reading them from the
  wing.
- `drawExpansionAirframes`. The roadmap lists it under drones, but it draws the strikers and
  stalkers. It belongs with the enemy art, so it waits for the effects area.
- New drone kinds or behaviours, apart from the Defensive guard in step 5.

## Assumptions

- No persisted keys change. The tuning summary keeps reading the drone count, and `Loadout` is
  unchanged.
- No randomness is involved. The order of `Map` and `Set` iteration (`droneLocks`, `contacts`,
  beam `hits`) and of the beam array must be kept exactly, because the traces record lock calls
  and beam ink.
- The trace harness (`npm run trace`) covers drones well. Every flight recording has a full
  loadout, both "ahead" and "free" formations are recorded, and the valley has buildings for beams
  to hit.

## Design

### Shared context

Each module takes a small context type of its own, as the enemy handlers do, and the scene
implements it. No module reaches into the scene through `this`.

```ts
// src/drones/drone-context.ts (new)
export type DroneContext = {
  readonly ship: Point;
  spawnDrone(x: number, y: number): DroneSprite;          // beam(this, x, y, "double")
  burst(x: number, y: number): void;
  signalLock(): void;
  halfWidth(actor: Image): number;
};
export type DroneSprite = Image & { hp: number; contacts: Set<Image> };
```

The tests use a recording double like `src/handlers/test-context.ts`, reusing its `fakeSprite`.

### Modules

| Module (new) | Owns today's | Moves out of `main.ts` |
|---|---|---|
| `src/drones/formation-strip.ts` | `formation`, `formationShowSeconds`, `formationDrawn`, `formationDroneCount` | `drawFormationHud` and the state change in `cycleFormation`. The scene keeps the `#formation-name` text and the voice line, since they are page and audio side effects. |
| `src/drones/drone-wing-state.ts` | `drones`, `reserves`, `droneLocks`, `orbit`, `shipHistory`, `historyTime`, `droneScanTime`, `scanDrones` | `deployDrone`, `damageDrone`, `updateDrones`, the drone half of `setLoadout`, and the reserve rule in chip pickup |
| `src/drones/drone-beams.ts` | `droneBeams`, `droneVolleyCooldown` | `fireDroneVolley`, `fireBeam`, `updateDroneBeams`, and the beam clean-up in the fly-in |

The `src/drones/` folder keeps the three together beside the existing pure modules. Those
modules stay where they are, so nothing that imports them changes.

## Steps

Each step is one PR. Before each: `npm run trace -- record before` on `main`. After each:
`record after`, then `compare`. All 15 recordings must be identical. Each PR also runs format,
lint, typecheck, the tests and the build, updates `agents/log.md`, and gets an independent agent
review, since the change touches shared code. It merges when green.

### Step 1 · Formation strip

- New `src/drones/formation-strip.ts`: `class FormationStrip`
  - `formation: number`
  - `get name(): FormationName`
  - `cycle(): FormationName`: advances the formation, restarts the show timer and returns the new
    name
  - `draw(ink, seconds, flying: number)`: today's `drawFormationHud` body, with `flying` passed in
  - `reset()`
- `main.ts`:
  - Replace the four fields with `private strip = new FormationStrip()`.
  - `cycleFormation()` becomes `const name = this.strip.cycle();`, followed by the DOM text and the
    voice line as today.
  - Every `formations[this.formation]` becomes `this.strip.name`, in `fireDroneVolley`,
    `updateDrones`, `drawLocks`, `drawHitAreas` and the enemy shot loop.
- New `src/drones/formation-strip.test.ts`:
  - cycling wraps after Free
  - the strip shows after a cycle and after the flying count changes, then hides once
    `formationHud.showSeconds` has passed
  - it redraws only when the lit formation or its visibility changes (the count of ink calls
    between two identical frames is 0)
  - nothing is drawn with no drones flying
- **Done when** the traces are identical and the new tests pass.

### Step 2 · Drone wing

- New `src/drones/drone-wing-state.ts`: `class DroneWing`
  - `drones`, `reserves`, `locks: Map<Image, Image>`
  - `reset()`
  - `deploy(context)`
  - `damage(index, context)`: tint, loss and reserve launch, as `damageDrone`
  - `setCount(count, context)`: the drone half of `setLoadout`
  - `forget(actor)`: the drone line of `invalidateTarget`
  - `clearHistory()`: the fly-in handoff
  - `step(seconds, formation: FormationName, enemies: Image[], enemyShots: Image[], context)`:
    the `updateDrones` body. The scene builds the two on-screen lists as today and passes them in,
    so the wing never sees the scene's arrays.
- A pure function `chipBanksReserve(levels: { cannon, missiles, drones }): boolean` takes over
  the full-loadout test in chip pickup. The scene still applies the chip.
- `main.ts` keeps `private wing = new DroneWing()`. These read `this.wing.drones`: the pause
  panel, the tuning summary, the demo's three drones, `catchingDrone`, `drawHitAreas`, and the
  fly-in hide and show.
- New `src/drones/drone-wing-state.test.ts`:
  - **Reserves:** a destroyed drone launches a reserve at full health; tints at 2 and 1 HP; a drone
    takes contact damage once per touch, and again only after it has separated.
  - **Locks:** in Free, each drone locks a different enemy, except that with a single enemy they
    share it; in Defensive they lock enemy shots, nearest the fighter; Ahead clears locks; a
    target that leaves the screen is dropped; `signalLock` is called on each new lock.
  - **Trailing history:** it samples every 0.04 s and keeps 64 points.
  - **`chipBanksReserve`:** true only at 4/4/4. This is the phase 4 behaviour that used to need
    the scene.
- **Done when** the traces are identical and the new tests pass.

### Step 3 · Drone beams

- New `src/drones/drone-beams.ts`: `class DroneBeams`
  - `reset()`: destroys any ink
  - `step(seconds, held, wing, formation, context)`: the `droneVolley` call plus `fireDroneVolley`
  - `update(seconds, terrain, actors, enemyShots, context)`: the `updateDroneBeams` body
- The context gains these, all implemented by the scene as today:
  - `addInk()`
  - `damageEnemy(actor, damage)`
  - `damageBuilding(obstacle, damage, elapsed)`
  - `terrainImpact(from, to, fraction)`
  - `removeEnemyShot(index)`
  - `stats` (fired, beam fired and hit counts)
  - `projectileCue()`
- New `src/drones/drone-beams.test.ts`:
  - Free and Defensive fire only from locked drones, while Ahead fires from all of them
  - a beam damages each enemy once
  - a beam damages a building once, however long it plays on the wall
  - a beam clears enemy shots it crosses and counts one beam hit per beam
  - a beam blocked by a wall stops there, and is removed once its tail passes
- **Done when** the traces are identical, the new tests pass, and `main.ts` has no `drone` field
  left except the three module instances.

### Step 4 · Close the area

- Update the roadmap's phase 6 list, the module notes in AGENTS.md's "Start here" if any file
  names change, and this plan's status.
- `main.ts` should be about 300 lines shorter.
- **Done (2026-12-18):** `main.ts` went from 1,916 to 1,673 lines. No file names in AGENTS.md's
  "Start here" changed, so it is unchanged.

### Step 5 · Defensive guard (gameplay change)

Edward's design (2026-12-18). In **Defensive**, the drones guard a short-range circle around the
fighter and shoot down enemy projectiles and missiles inside it, ramming any that get too close.
This is the only step that changes behaviour. The recordings fly Ahead and Free, so they should
stay identical, and any difference is a defect in another formation. Every number below is a Tune
slider under **Drone lasers**. All but the circle's width and the lunge circle's size are starting
values to tune on the iPad.

| Rule | Value | Notes |
|---|---|---|
| Guard circle | 156 px across (78 px radius), around the fighter's centre | Three times the fighter's 52 px width (Edward). Drawn as a faint ring while Defensive has drones. |
| Targets | Enemy shots and missiles inside the guard circle only | Today Defensive locks the shot nearest the fighter anywhere on screen. Enemies are never targeted in this mode. |
| Fire rate | 4 × today: a volley every 0.125 s, without the cannon held | Today's 0.5 s, on the cannon, stays for the other formations. |
| Beam | Half today's length and half its width | Starting values; Edward asked for smaller. |
| Turn speed | 3 × today (3π rad/s) | In Defensive only. |
| Lock overlay | A circle around each target and a red dashed line from the drone to it | The circle exists today (a 6 px ring); the dashed line is new. |
| Ram | A shot within 32 px of the fighter's centre (2 × its 16 px hit circle) sends the nearest drone lunging at it, at high speed, to meet it before it reaches 20 px | Edward asked for 25% larger than the hit circle (20 px), but a shot crosses the 4 px between 20 and 16 px in under a frame, so the lunge starts further out (Edward, 2026-12-18). Contact uses today's catch: the shot is destroyed. |
| Ram cost | 1 HP, as a catch costs today | At 0 HP the drone is lost and a reserve launches (Edward). |

- **Where it goes:**
  - `src/drone-wing.ts`: the guard slot, turn rate and lunge steering, as pure functions.
  - `src/drones/drone-wing-state.ts`: guard targeting, picking the lunging drone, and the ram catch.
  - `src/drones/drone-beams.ts`: the Defensive volley clock and beam size.
  - `src/drone-fire.ts`: the new rules object, `droneGuardRules`.
  - `main.ts`: draws the ring and the dashed lines through the lock overlay, as today's lock rings.
- **Tests, which fail before the change:**
  - Only shots inside 78 px are locked, and enemies never are.
  - The volley interval is 0.125 s in Defensive and 0.5 s otherwise; Defensive fires with the
    cannon released, and the others do not.
  - The beam is half length and half width in Defensive.
  - The turn per frame is 3 × in Defensive only.
  - A shot crossing 32 px triggers exactly one lunging drone, the nearest; the drone catches it
    before the 20 px line at the fastest enemy shot speed (350 px/s); the drone loses 1 HP.
  - The guard circle and lunge circle scale with their sliders.
- **Checks:** traces identical (Ahead and Free); a headless Chromium run in Defensive against the
  Switchyard; then an iPad playtest link with the full loadout.
- **Trigger:** in Defensive the drones fire on their own, without the cannon held (Edward,
  2026-12-18). The other formations still fire only while the cannon is held.

## Risks and what to check first

- **Iteration order.** If a trace differs at a lock or beam line, check first that `droneLocks` and
  each beam's `hits` keep the same insertion order, and that the beam array is still walked from the
  end.
- **Frame order.** `updateDrones` runs before the enemy shots fly and `updateDroneBeams` runs after.
  Moving a call across another stage changes the traces. Keep every call where it is.
- **Restarts.** `create`, `clearSky` (the practice respawn) and `beginValleyFlyIn` each reset
  drone state today. Each module's `reset` must be called from exactly those places. Check the
  valley handoff first: it clears the history and shows the drones.
- **Destroyed sprites.** `damageDrone` destroys the sprite while the wing step is still walking
  the array (the `hp === 0` break). Keep the same loop shape.

## Effort

Five PRs. Steps 1 and 3 are small. Step 2 is the largest of the moves, at about 150 lines plus the
tests. Step 5 is a feature of about the same size, mostly rules and tests.
