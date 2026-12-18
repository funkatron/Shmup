# Plan: move the drones out of `main.ts`

Status: **draft for Edward's OK** (2026-12-18). Phase 6 of the [roadmap](roadmap.md), first area.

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
- New drone kinds or behaviours (Edward's ideas). These come after this series.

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
  - cycling wraps after Trailing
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

Four PRs. Steps 1 and 3 are small. Step 2 is the largest, at about 150 lines moved plus the tests.
