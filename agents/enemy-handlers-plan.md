# Plan: per-enemy handlers for `advance` and `damageEnemy`

Status: **approved by Edward** (2026-12-17), with the two open questions answered below. Step 0 lands
with the plan.

## Goal

Split the two remaining large methods in `src/main.ts` without changing behaviour:

- `advance(deltaMs)`, 437 lines: the whole frame, including every enemy's spawn, flight and fire.
- `damageEnemy(actor, damage)`, 194 lines: a chain of `if` branches, one per enemy kind, each
  lowering hit points, flashing the hull, scoring, exploding and clearing locks.

After the plan, each enemy kind owns its state, its frame step and its response to a hit in one
module. `advance` becomes a short, readable frame order, and `damageEnemy` becomes a lookup.

## Out of scope

- Any gameplay, tuning, art or sound change. Every step must leave the seeded traces identical.
- The player's weapons (cannon, missiles, drones, beams), the background, the valley camera, the
  pause panel and the HUD. They stay in `src/main.ts` for now.
- A component or entity system, or a new dependency.
- Changing the rules modules (`src/scout.ts`, `src/raider.ts`, …), which already hold the numbers.

## Assumptions

- The order things happen in a frame is part of the behaviour. A handler may not reorder spawns,
  moves, shots or score changes relative to the current code.
- The order of the branches in `damageEnemy` is behaviour too: the lookup checks enemies in the
  current order (Reaper, Bastion guns, stalkers, strikers, scouts, Super Warden, carrier, Warden
  patrol, frigate, raider).
- Phaser sprites stay owned by the scene; handlers receive them and must not create scene objects
  except through the context below.

## Design

### Shared context (`src/flight-context.ts`, new)

A type the scene implements, giving handlers the services they share today through `this`:

```ts
export type FlightContext = {
  readonly ship: Point;
  readonly mirrored: boolean;
  fireShot(shot: EnemyShot): void;            // pushes onto the scene's enemyShots
  moveEnemy(actor: Image, to: Point, entering: boolean, contact: TerrainContact): void;
  invalidateTarget(actor: Image): void;
  flashHull(actor: Image, hull: string): void;
  addScore(points: number): void;
  recordKill(kind: string): void;
  explode(x: number, y: number, hull: Hull, kind?: BlastClass): void;
  cue(name: CombatCue): void;                 // combatAudio.cue / projectile / voice
};
```

The scene passes `this` (it already has every member). Nothing is copied, so there is no state to
keep in sync.

### Handler shape (`src/enemy-handler.ts`, new)

```ts
export type EnemyHandler<Context extends FlightContext = FlightContext> = {
  /** True if this handler owns `actor`. Checked in the fixed order above. */
  owns(actor: Image): boolean;
  /** Applies a hit; the scene has already counted it in stats.hits. */
  hit(actor: Image, damage: number, context: Context): void;
};
```

Neither `reset` nor the frame step is in the shared type (step 4 settled this): enemies are reset
with different inputs and stepped at different points of the frame and with different inputs (route
clock, terrain, roof scroll). Each handler exposes its own `step(...)`
with the arguments it needs, and `advance` calls them in today's order.

### Modules

| Module (new) | Owns today's | Moves out of `main.ts` |
|---|---|---|
| `src/handlers/reaper-handler.ts` | `reapers`, `reaperOf` | `updateReaper`, the Reaper branch of `damageEnemy` |
| `src/handlers/bastion-handler.ts` | `bastions` | `updateBastions`, `isBastionGun`, the gun branch |
| `src/handlers/stalker-handler.ts` | `stalkers` | `updateStalkers`, the stalker branch |
| `src/handlers/striker-handler.ts` | `strikers` | `updateStrikers`, the striker branch |
| `src/handlers/patrol-handler.ts` | `patrol`, `patrolHp`, `patrolState` | `updatePatrol`, the patrol branch, the patrol spawn in `advance` |
| `src/handlers/route-handler.ts` | the curtain gates (`stepCurtainGates`) and the enemy missile speed scale. The wave clock (`carrierTime`), new-wave test and mirroring stay in the scene, since every route enemy reads them. The scout, carrier, frigate and raider sprites, HP and clocks live in their own handlers. | the `untilBoss > 3` block of `advance`, `updateFrigateSalvo`, their branches |
| `src/handlers/boss-handler.ts` | `boss`, `bossHp`, `bossMeter`, `bossBeam` (on the handler since step 2); `bossState`, `beamHit` and the beam geometry (step 3) | `updateBoss`, the boss branch (its defeat sequence) |

No persisted keys are added or changed.

## Steps

Each step builds, passes the full suite, and leaves every trace below identical. Each is its own PR,
merged when green after an independent agent review, as for the split series.

0. **Keep the trace harness in the repository.** Done: `tools/trace/trace.mjs` merges the seeded
   Playwright traces used for the split series (input, lock overlay, beams, drone wing, plumes,
   enemy shots) into nine recordings, and adds the score and every visible object on the display
   list. `npm run trace -- record <label>` writes to `tools/trace/out/<label>/` (git-ignored) and
   `npm run trace -- compare <label> <label>` names the first differing line. Three runs on the same
   commit were identical; adding one point to every score changed seven of the nine (the two input
   traces do not score). This step adds no game code.
1. **Context type.** Done: `src/flight-context.ts` holds `FlightContext` and the `TerrainContact`
   type, and `FlightScene` implements it, which made its eight members public. It starts with the
   members the scene already had (ship, mirrored, moveEnemy, invalidateTarget, flashHull,
   addScore, recordKill, explode); `fireShot` and `cue` join with the first frame step that needs
   them, rather than as unused methods now. `tsc` passes and all nine traces are identical.
2. **Hits first, one enemy per PR, simplest first:** striker, stalker, scout, Reaper, Bastion gun,
   Warden patrol, frigate, raider, carrier, then the Super Warden. Each PR moves one branch of
   `damageEnemy` into its handler's `hit` and replaces it with `if (handler.owns(actor)) return
   handler.hit(actor, damage, this)`, keeping the branch order. Unit tests per handler use a fake
   `FlightContext` that records calls (score, explode, invalidate, flash), so each test asserts
   outcomes: hit points, visibility, score and the kill record. Done when: all traces are identical
   and the moved enemy is killed in at least one of them (each flight trace logs kills by class
   every tenth frame).
   - Striker: done. `src/enemy-handler.ts` holds `EnemyHandler` (`owns`, `hit`; `reset` joins with
     the frame steps), `src/handlers/striker-handler.ts` owns the squadron, and
     `src/handlers/test-context.ts` has the recording context and sprite stand-in. The opening and
     valley traces never reach the strikers (they join 50 s in), so the harness gained the Shipyard
     and Reactor encounters, which down 28 to 35 strikers each.
   - Stalker: done. `src/handlers/stalker-handler.ts` owns the wave, including the rule that a
     stalker ignores hits until its approach is over. The valley and Reactor traces down 3 to 10.
     While checking it, one Reactor recording differed before the first frame when four ran at
     once: the game ran a varying number of real frames between creating the scene and the trace
     stopping its loop. The harness now wraps Phaser's step from `postBoot`, feeding fixed frames
     until the fighter exists and then stopping, so every recording starts from the same frame.
   - Scout: done, in its own `src/handlers/scout-handler.ts` rather than the route handler: the
     scouts are an array of sprites like the strikers, while the carrier, raider and frigate are
     single sprites with hit points held in the scene. Any hit downs a scout; 9 to 80 per trace.
   - Reaper: done. `src/handlers/reaper-handler.ts` owns the Reapers and their `Reaper` type; the
     scene's `reaperOf` became `owns`. The hull flashes cracked at or below `reaperCrackedShare`.
     Each valley and Reactor trace downs one Reaper and shows the cracked hull.
   - Bastion gun: done. `src/handlers/bastion-handler.ts` owns the installations (keyed by roof
     entry). A falling gun needs a phosphor blast without an explosion's sound or kill count, so the
     context gained `blast(x, y, kind)`. `isBastionGun` stays in the scene: it works by elimination
     (an enemy kind of "scout" that is not a scout), and swapping in `owns` could change its answer
     for a gun whose roof has scrolled away. The Lower Valley (Free) trace silences one installation.
   - Warden patrol: done. `src/handlers/patrol-handler.ts` owns the patrol's sprite and hit points
     (`patrolState` follows with the frame step). The debrief's Warden count joined the context as
     `countWarden()`, and the traces now log it. The Shipyard and Reactor traces each down the
     patrol. A second harness defect showed up here: the display list's order depends on whether
     Phaser rendered before the loop froze (it sorts by depth only when rendering), so the trace now
     sorts each frame's object lines.
   - Frigate: done, in its own `src/handlers/frigate-handler.ts`. It owns the four pieces of state
     its hit touches (sprite, hit points, the encounter flag and the salvo ignition timer); its age,
     cooldown, aim and mirror stay in the scene until its frame step moves. The Shipyard and Reactor
     traces each down two frigates.
   - Raider: done, in its own `src/handlers/raider-handler.ts`, owning the sprite (the scene's
     `target`) and hit points. Its age, cooldown and shots stay in the scene until its frame step.
     The opening, Shipyard and Reactor traces down three to six raiders each.
   - Carrier: done, in its own `src/handlers/carrier-handler.ts`, owning the sprite and hit points.
     The chip it drops belongs to the pickups, so the scene keeps the chip, its drift and the drop
     order and offers `dropChip(x, y)` on `FlightContext`. The opening traces down one carrier and
     the Shipyard and Reactor traces four, with the same chips.
   - Super Warden: done, in `src/handlers/boss-handler.ts`, with its whole defeat sequence as one
     piece (the decision below): hit stages and cues, the kill, the bursts, clearing the field and
     the debrief, whose report is now a pure `debriefReport(stats)`. The handler owns the sprite,
     hit points, meter and beam ink. The scene-wide parts it asks for (`cue`, `burst`,
     `clearField`, `after`, and reading `demo`, `score` and `stats`) are on a `BossContext` that
     extends `FlightContext`, since no other enemy needs them. Both Super Warden traces down it,
     and a separate browser check showed the same debrief before and after.
3. **Frame steps, one enemy per PR:** strikers, stalkers, Reapers, Warden patrol, Bastions, then the
   route block, then the Super Warden. `advance` calls `handler.step(...)` at the same point as
   today's `update…` call. Done when: all traces are identical across the opening, Lower Valley and
   Super Warden encounters, in Ahead and Free.
   - Strikers: done. `StrikerHandler` gains the launch clock and sweep direction (the scene's
     `strikerAge` and `strikerMirror`), `reset(makeSprite)` where `create` built the squadron, and
     `step(seconds, { untilBoss, squadron }, context)` in place of `updateStrikers`. Its tuned
     speed and width come in through its constructor. `FlightContext` gains `clearFlash`,
     `enemyShot` and `playIncoming`, which the other frame steps will share. The Shipyard and
     Reactor traces down 28 to 35 strikers each.
   - Stalkers: done. `StalkerHandler` gains the wave clock and wave count (the scene's
     `stalkerAge` and `stalkerWave`), `reset(makeSprite)` and `step(seconds, { elapsed, untilBoss,
     wave }, context)` in place of `updateStalkers`. `FlightContext` gains `addActor`,
     `removeActors` (the Bastions will share it) and `groundShadow`. The shadow and fade numbers
     are named. The Lower Valley and Reactor traces down 3 to 10 stalkers each.
   - Reapers: done. `ReaperHandler` gains `reset(arrivals, makeSprite)` and `step(seconds,
     { elapsed, untilBoss }, context)` in place of `updateReaper`, with the blade's layers, reach
     and hit area (`reaperHit`, still read by the scene's hit areas) moved beside it. `cue` moves
     from `BossContext` up to `FlightContext`, which also gains a read-only `stageInk` and
     `fighterStruck()`; the Super Warden's beam can share the latter in its own step. A harness
     gap showed up here: the traces did not log the stage ink, so neither the stalkers' shadows
     nor the Reaper's blade had been compared. The traces now log it; recordings before the
     stalker PR, before this one and after it are identical.
   - Warden patrol: done. `PatrolHandler` gains the patrol's flight state (the scene's
     `patrolState`), `reset()`, `arrive(context)` for its entry and `step(seconds, context)` in
     place of `updatePatrol`. When it arrives is still the route's decision, so the scene calls
     `arrive` from the route block until that block's own step moves. The Shipyard and Reactor
     traces each down the patrol.
   - Bastions: done. `BastionHandler` gains `reset()` and `step(seconds, { roofs, roster,
     makeGun }, context)` in place of `updateBastions`. Which roofs stand is the valley's and the
     buildings' business, so the scene's `bastionRoofs()` lists them (entry and the centre of the
     roof's lower edge) and the handler mounts, aims, fires and draws. Removing a gone roof's guns
     uses `removeActors`; arming a new roof uses `addActor`. The Lower Valley free-flight trace
     silences an installation.
   - Route block, split by enemy: it holds four enemies' steps, so each moves in its own PR
     (frigate, raider, then the carrier, scouts and curtain gates), keeping each diff small enough
     to review against the traces.
   - Frigate: done. `FrigateHandler` gains the frigate's clocks (the scene's `frigateAge`,
     `frigateCooldown`, `frigateAim` and `frigateMirror`), `reset()` and `step(seconds, { arrives,
     mirrored, contact }, context)`, in place of the frigate's part of the route block and
     `updateFrigateSalvo`. The route still decides the beat it may arrive on. Its end-of-flight
     check now runs just after the patrol's arrival rather than just before; the two touch
     different sprites and no shared state. `FlightContext` gains `enemyMissile(x, y, vx, vy,
     rotation)`, which the curtain gates will share. The Switchyard and Reactor traces each down two
     frigates and draw its launch flames thousands of times.
   - Raider: done. `RaiderHandler` gains the raider's clocks (the scene's `raiderAge`,
     `raiderCooldown` and `raiderMirror`), `reset()`, `step(seconds, { roster, mirrored, contact },
     context)` where the scene moved it, and `fire(seconds, active, context)` where the scene fired
     it, after the enemy rounds move. Its relaunch now runs with its move, after the patrol's
     arrival and the frigate's step instead of before them; none of them reads another's state.
     `retreatOrigins` stays in the scene: every enemy retreats from it before the Super Warden. The
     Neon Port, Switchyard and Reactor traces down 3 to 6 raiders each.
   - Scouts: done. `ScoutHandler` gains `step({ newWave, waveTime, lastWaveTime, roster,
     mirrored, course, contact }, context)` in place of the scouts' loop at the end of the route
     block. A new wave's untargeting and un-downing of the scouts moves with it, from the top of the
     block to the scouts' step; nothing between reads either. The tuned scout speed comes in through
     the constructor. Every flight trace but the Super Warden's downs 17 to 80 scouts.
   - Carrier and curtain gates: done, which finishes the route block. `CarrierHandler` gains
     `reset()` and `step({ newWave, waveTime, roster, mirrored, contact }, context)`; its new-wave
     restart moves from the top of the block to its step. The new `src/handlers/route-handler.ts`
     holds `stepCurtainGates({ gate, beats, waveTime, lastWaveTime }, context)` and the enemy
     missile speed scale, with the lanes, warning and chevron numbers named. What is left of the
     block is the wave clock, the mirroring, the patrol's arrival beat and the calls in order. The
     Switchyard and Reactor traces draw the chevrons 204 and 612 times and down four carriers.
   - Super Warden: done, which finishes step 3. `BossHandler` gains its flight state (the scene's
     `bossState`), `beamHit`, `reset()` and `step(seconds, context)` in place of `updateBoss`; its
     width, beam geometry and drawing numbers move beside it, and the scene imports
     `superWardenWidth` for its hit area. `BossContext` gains `clearSky()`, which hides every other
     enemy and ends their retreats as it arrives; the beam's strike uses `fighterStruck()`.
     `hullScale` moves from the scene to `src/hull-art.ts` beside `hullFit`, so the handler can scale
     its hull. The trace harness now logs the boss's meter and beam inks, which, like the stage ink,
     exist before new graphics are logged; both Super Warden traces draw them thousands of times
     and down it twice.
4. **`damageEnemy` becomes a lookup** over the handlers in the fixed order, and `advance` reads as
   the frame order with a one-line comment per stage. Done when: `main.ts` has no enemy-specific
   branches, and the traces are identical.
   - Done in part. `damageEnemy` counts the hit and asks `hitOrder`, the handlers in the fixed
     order, which one owns the actor. `EnemyHandler` takes the context its hit needs as a type
     parameter, so the Super Warden's `BossContext` is checked rather than assumed. `advance` marks
     its four enemy stages with a comment each. `reset` and `step` stay per handler: their inputs
     and frame positions differ. Every enemy kind is downed in at least one trace, through the
     lookup, and all thirteen traces are identical.
   - Not done: `main.ts` still branches on enemy kinds in `enemyKind`, `halfWidth`, `halfHeight`
     and `isBastionGun` (hit areas and the lock overlay), the Super Warden's lock colour, and
     `clearSky`. Proposed step 5: each handler reports its actors' kind and hit area, and those
     lookups go through `hitOrder` too. It needs Edward's OK, since it widens the handler type.
5. **Handlers report hit areas and lock brackets** (Edward's OK, 2026-12-17), one PR per piece,
   looked up through `hitOrder`. Done when: `main.ts` has no enemy-specific branches outside
   `clearSky`'s skip of the boss, and the traces are identical.
   - Hit areas, done. `EnemyHandler` gains `hitArea(actor): HitArea`. The flying kinds size theirs
     from their tuned width (scout, frigate and raider now take it through the constructor), the
     Wardens from their hulls, and the Reaper and roof guns keep their fixed boxes. The scene's
     `enemyKind` and `isBastionGun` are gone; `halfWidth` and `halfHeight` ask the owning handler,
     and an actor no handler owns throws. All thirteen traces identical.
   - Lock brackets, done. `EnemyHandler` gains an optional `lockBrackets(actor)`; the Super Warden
     and patrol bracket their whole hull's width, and every other kind gets `standardLockBrackets`
     (its hit area plus a margin, never shorter than a small ship), beside the handler type. There
     was no separate Super Warden lock colour: lock colours are per target. All thirteen traces
     identical; widening either Warden's brackets by a pixel changes the boss, Switchyard and
     Reactor traces, so the recordings do cover them.
   - What remains in `main.ts` names the Warden sprites only to create them, list them as actors,
     fade the overhead for the boss, time the patrol's arrival and keep the boss in `clearSky`, which
     the boss itself calls. None of it branches on an actor's kind, so step 5 is done.

## Risks and what to check first

- **Frame order drift.** Moving a spawn or a shot one stage earlier changes the traces. If a trace
  differs, first diff the per-frame shot list and spawn frames against the baseline.
- **Shared fields.** `mirrored`, `carrierTime` and `roster()` are read by several enemies. They stay
  in the scene and are passed into `step`, so no handler writes another's state.
- **Restart paths.** `create`, the practice respawn and `beginValleyFlyIn` reset enemy state in
  several places today. Each handler's `reset` must be called from exactly those places; the boss
  trace showed stale attack values after a practice respawn before, so check that path first.
- **Hidden reads in drawing.** `drawExpansionAirframes`, `drawLocks` and `drawHitAreas` read enemy
  arrays directly. Handlers expose read-only lists for them rather than moving the drawing.

## Effort

About 20 small PRs: 1 for the harness, 1 for the context, 10 for hits, 7 for frame steps and 1 to
finish. Each is a short review against unchanged traces.

## Decisions

- **Trace harness:** commit it under `tools/trace/` (Edward, 2026-12-17).
- **Super Warden defeat sequence:** move it as one piece into `src/handlers/boss-handler.ts`; do not
  split it further in this series (Edward, 2026-12-17).
