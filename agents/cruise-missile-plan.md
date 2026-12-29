# Cruise missiles: curtains you can shoot through

Issue [#204](https://github.com/funkatron/Shmup/issues/204). Written 2026-12-28. **Status: all three pieces are built. None has been flown by Edward yet.**

## What Edward asked for

- "The curtains of missiles that come down, I think those need to be destructible with normal cannon shots and beam weapons. Right now, they're not. And they're treated as projectiles. And I would like to treat them and maybe redesign them to be more like cruise missiles."
- "Kind of like Life Force, where you have to shoot through walls."
- "It also might give us an opportunity to try different formations and shapes."

His answers on 2026-12-28:

| Question | His answer |
|---|---|
| How tough is each? | **3 cannon hits.** |
| Does the curtain keep its gap? | **Yes, the two-lane gap stays.** |
| Which formations first? | **All four: spiral, V wedge, staggered rows, diagonal sweep.** The straight row stays as one. |
| Do the fighter's homing missiles lock on to them? | **Yes.** |
| The Super Warden's curtains? | **Yes, now.** |

## Piece 1 · A cruise missile is an enemy (done)

- `src/cruise-missile.ts`: `cruiseRules` (`hp: 3`, `score: 50`), its hit area and its contact area (see Their look, below), `cruiseGone`.
- `src/handlers/cruise-handler.ts`: `CruiseHandler` with `launch(sprite, vx, vy, context)`, `step(seconds, contact, context)`, `clear(context)` and the `EnemyHandler` members. A missile is an actor, so locks, drone beams, the super bomb and the hit-area overlay all see it with no further code.
- `FlightContext.cruiseMissile(x, y, vx, vy)` launches one. `stepCurtainGates` (`src/handlers/route-handler.ts`) calls it where it called `enemyMissile`.
- `src/main.ts`: steps the handler before the roof guns, draws each one's exhaust with `drawEnemyPlume`, clears them with the enemy's fire when the shield goes off (`clearEnemyFire`), and leaves them out of `crowdSample()`.
- It flashes to `cruise-missile-flash` (`src/beam.ts`), sounds as a small hull (`hitSizeOf`), bursts as the new `missile` blast (`src/phosphor.ts`) with the scout's explosion sound, and has a `missile` line in the debrief.

**Drones** treat them as they did the missiles they replace: one that meets a drone bursts on it and costs the drone a hit; in Defensive the drones lock and ram them and the guard beams shoot them (`DroneContext.hazards` and `struck`, `BeamContext.isHazard`). In the other formations the beams shoot them as they do any enemy.

## Piece 3 · The Super Warden's curtain (done)

`src/handlers/boss-handler.ts`: a `barrage` launches `context.cruiseMissile` where it fired `enemyShot`. Six across, straight down at its shot speed (250 px/s). Its fans stay rounds.

## Their look (done)

Edward, 2026-12-29: "C but more like a cruise missile", about twice the old size, and only the body hurts, not the wings. C was a winged missile with a solid dark red hull and a yellow band. It is painted in `src/cruise-art.ts`; its measures are in `src/cruise-missile.ts` (`cruiseBody`, `cruiseSpan`, `cruisePlume`), and its hit and contact areas follow from them. The frigate's and other small missiles keep the old look.

## Silos, speed and fewer curtains (done)

Edward, 2026-12-29, after flying pieces 1 to 3. This replaces parts of piece 2 below: the beats, the chevrons and `CurtainGates`' frame.

- Curtains launch from silos (`src/missile-silos.ts`), climb and tip over (`src/cruise-climb.ts`), then dive at 200 px/s, up from 118 (`curtainSpeed`). A climbing missile cannot be hit and hurts nothing.
- 16 curtains on the route where there were 56, written by hand in `src/meridian.ts` (`curtains`: pass, beat, shape, gap).
- A sixth shape, the funnel, and a wider sway for the spiral: 30 px either way.

## Piece 2 · Formations (done)

**Goal:** a curtain is one of five shapes, each with the two-lane gap, chosen by the route.

**Built as designed below, with these differences:**

- A diagonal changes sides with the pass (`FlightContext.mirrored`), not on odd beats. Counted within a pass, Arc Reactor's diagonal is always the first beat; counted through the district, every one of Crown Gate's is odd. Either way one district would only ever have swept from one side.
- `CurtainGates.step(seconds, frame, context)` takes the step's seconds, because the wave clock starts again with each pass.
- A curtain once begun is finished, even if a patrol Warden arrives in the middle of it. A curtain whose beat comes while one is on screen is still skipped. When the shield clears the enemy's fire, the rest of a curtain still launching goes with it.
- `route` in `src/meridian.ts` works out the shape for each beat, carrying a district's turn on from one pass to the next.

**Design**

- New pure module `src/curtain-shapes.ts`:
  ```ts
  export type CurtainShape = "row" | "wedge" | "stagger" | "diagonal" | "spiral";
  /** One missile of a curtain: its lane, how long after the beat it launches, and its sideways sway. */
  export type CurtainLaunch = { lane: number; delay: number; sway?: { reach: number; period: number; phase: number } };
  export function curtainLaunches(shape: CurtainShape, gap: number): CurtainLaunch[]
  ```
  with 9 lanes and `closed(lane) = lane !== gap && lane !== gap + 1`, as in `route-handler.ts` today.
  - `row`: every closed lane, `delay: 0`. Today's curtain.
  - `wedge`: `delay = 0.18 * distance in lanes from the gap's nearer lane`, so the missiles beside the gap lead and the wall falls away to both sides.
  - `diagonal`: `delay = 0.14 * lane`, or `0.14 * (8 - lane)` on odd beats, so it arrives on one side first.
  - `stagger`: two rows. Even closed lanes at `delay: 0`, odd closed lanes at `delay: 0.6`.
  - `spiral`: every closed lane at `delay = 0.12 * lane`, each with `sway: { reach: 20, period: 1.6, phase: lane * 0.7 }`, so the wall corkscrews and the gap swings by half a lane either way. **Check that a fighter in the middle of the gap is never touched:** the gap is 80 px wide, the sway 20 px, the contact half-width 3 and the fighter's 6.
- `Cruise` (in `cruise-handler.ts`) gains optional `sway` and a launch `x`; `step` adds `reach * sin(2π * age / period + phase)` to x. `FlightContext.cruiseMissile` gains an optional `sway` argument.
- `stepCurtainGates` becomes a small class `CurtainGates` (same file) that keeps the launches still waiting: on a beat it queues `curtainLaunches(shape, gap)` with their delays, and each step launches those now due. The chevrons warn of every closed lane as now. `reset()` empties the queue; `main.ts` calls it where it resets the other handlers.
- `src/meridian.ts`: each district names its shapes, used in turn beat by beat: `curtainShapes: readonly CurtainShape[]`. Start with Switchyard `["row", "wedge"]`, Arc Reactor `["diagonal", "stagger", "row"]`, Crown Gate `["spiral", "wedge", "stagger", "diagonal"]`. Pass them to the gates in the frame, as `beats` is.

**Tests**

- `src/curtain-shapes.test.ts`: every shape leaves both gap lanes empty for every gap 0 to 7; `row` equals today's lanes; no delay exceeds 1.5 s; the spiral's sway keeps clear of the gap's middle at every moment (sample a period).
- `route-handler.test.ts`: a beat queues its shape and launches each missile when its delay has passed, once; a Warden on screen still skips the curtain; `reset` drops what was waiting.
- `cruise-handler.test.ts`: a swaying missile's x follows its sway about its launch x.
- All checks, `npm run trace -- summary` for page errors, and a look at screenshots of each shape (see the log entry of 2026-12-28 for how they were taken).

**Done when** each shape can be seen in the Switchyard, Arc Reactor and Crown Gate practice links, and Edward can shoot through each.

## Open questions for Edward

- **Score.** 50 each is a guess.
- **Speed.** The route's fall at 118 px/s; the Super Warden's at 250.
