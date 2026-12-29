# Ground enemies: turrets, tanks, SAM vehicles, gunboats and an armoured train

Part of issue [#203](https://github.com/funkatron/Shmup/issues/203). Written 2026-12-29. **Status: go-ahead given 2026-12-29. All pieces are built; piece 6, his flights, is next.** He set a density floor with it: see the log. Where the code and this plan differ, the code is right: the script's times moved to keep clear of the silo batteries, units appear at y = −360, a SAM vehicle drives 2.2 s before its first stop and 1.4 s between salvoes, and Tune has two sliders for all ground enemies in place of one set for each.

![The five kinds, placed in the running game](../docs/ground-enemies.png)

![The design board](../docs/ground-enemies-design.png)

The models are real drawing code, `src/ground-art.ts`, with tests. 
## What Edward asked for

- 2026-12-28: "Rely a little bit more on land-based enemies like turrets ... guys who are like sitting on the sides of the level, or are on the ground, in like outside of the valley." "All the enemies we designed are air based."
- 2026-12-29: "Start designing the ground enemies." Then: "Let's also add mobile surface-to-air missile vehicles." And: "Let's give those vehicles a little more detail too. Give them a nice design pass."

His answers on 2026-12-29:

| Question | His answer |
|---|---|
| Which kinds? | **All four shown** (flak turrets, tanks, armoured train, gunboats), and SAM vehicles, which he added. |
| How do they fit with the air? | **Steady background:** a few in almost every pass. |
| How dangerous? | **Real pressure:** frequent fans that force you to move. |
| Can a missile silo be destroyed before it launches? | **No.** Silos stay scenery. |

## The five kinds

First values, for his flights to correct. World units are the street's own (`streetView`, `src/scenery.ts`); the street scrolls at 62 a second (`streetSpeed`), so a parked unit is on screen for about 9 seconds.

| Kind | Where | Moves | Hit points | Attack | Score |
|---|---|---|---|---|---|
| **Flak turret** | every district but the valley, at the sides | no | 6 | 0.45 s aim line, then a 3-shot fan 24° wide at 210 px/s, every 1.4 s | 150 |
| **Tank** | Arc Reactor, Crown Gate; groups of 2 or 3 | 12/s toward the pilot | 8 | 0.4 s aim line, then 2 rounds 0.15 s apart at 240 px/s, every 1.8 s | 200 |
| **SAM vehicle** | Switchyard, Arc Reactor, Crown Gate; one at a time | 18/s, stops to fire | 10 | raises its rack for 0.9 s, launches 2 missiles 0.5 s apart, lowers it, drives on; again after 3 s | 300 |
| **Gunboat** | Neon Port's channel | 10/s toward the pilot, weaving 12 units | 10 | as the flak turret, 2.0 s apart | 250 |
| **Armoured train** | Switchyard, once | 8/s toward the pilot | twin-gun cars 8 each, cannon car 14, engine 12 | twin-gun cars as the flak turret; cannon car: 0.8 s aim line, then a 5-shot fan 44° wide at 230 px/s, every 2.4 s | 250 a car, 1,000 more for all four |

**A SAM's missile** climbs and tips over like a silo's (`climbPose`), then turns toward the fighter at up to 70° a second for 1.4 s and flies straight after that, at 190 px/s. It takes 2 cannon hits, against a curtain missile's 3. A pilot who moves sideways late outruns the turn.

## Rules that hold for all of them

1. **They never touch the fighter or the drones.** They are on the ground. Handlers leave out `contactArea`, and a new `DroneContext.isGround(actor)` keeps drones from being damaged by flying over them. That also frees drones from the valley's roof guns, which hurt them today.
2. **Everything the fighter fires hits them,** as it does roof guns: cannon, missiles, drone beams, the super bomb. They can be locked.
3. **A heavy keeps its entrance.** None enters in the 4 s before a pass with a patrol Warden or a Reaper, or in the first 6 s of one. `context.holdsFire` already silences them near a Warden.
4. **A curtain keeps its moment.** Ground guns start no volley from 0.85 s before a curtain's beat until 3 s after it. A street unit enters at least 2 s before or after the battery passes the same place, so the two never overlap.
5. **They fire only from above the fighter** and once on screen: `stepBastionGun`'s own rule.
6. **They do not count as ships** in `crowdSample()`, so the empty-sky scouts and the pass that waits work as they do now.
7. **What is destroyed stays on the ground** as a dark wreck and scrolls away.
8. **Colour:** hot orange edges (`0xff7a4d`) on dark red plates, so they never read as scenery. Their rounds are the ones every enemy fires.

## The ground script

`groundScript` in the new `src/ground-script.ts`, beside `passScript` in spirit: written by hand, one line a unit.

```ts
export type GroundKind = "flak" | "tank" | "sam" | "gunboat" | "train";
/** Pass within the district, seconds into it that the unit's middle crosses y = -300, its kind, and x from the avenue's middle. */
export type GroundEntry = readonly [pass: number, beat: number, kind: GroundKind, x: number];
export const groundScript: Record<DistrictId, readonly GroundEntry[]>
```

| District | First draft |
|---|---|
| Neon Port | 2: flak −150 at 2 · 3: gunboat −34 at 3 · 4: flak 150 at 2 · 5: gunboats −34 at 1 and 36 at 4 · 6: flak −150 at 1, 150 at 6 · 7: gunboat 0 at 2, flak 150 at 6 · 8: flak −150 at 1, 150 at 3 · 9: gunboats −36 at 1 and 34 at 3, flak −150 at 6 · 10: flak 150 at 2 · 11: flak −150 at 1 |
| Switchyard | 1: flak −152 at 1 · 2: flak 152 at 0.5, flak −152 at 7 · 3: sam 0 at 1 · 5: flak 152 at 6.5, −152 at 8 · 6: train −12 at 1 · 7: flak 152 at 4 |
| Lower Valley | none: it has its roof guns |
| Arc Reactor | 1: flak −108 at 6.5 · 2: flak 108 at 6 · 3: tanks −34 at 5, 34 at 5.6 (Warden next: nothing after 6) · 5: flak −108 at 6.5, sam 20 at 8.5 · 6: flak 108 at 6 · 7: tanks −36 at 5, 36 at 5, 0 at 6 |
| Crown Gate | 1: flak −102 at 6.5, 102 at 7.5 · 2: tanks −30 at 6, 30 at 6.6, sam 0 at 9 · 3: flak 102 at 5 · 5: flak −102 at 6.5, 102 at 8 · 6: flak −102 at 5 · 7: flak 102 at 0 |

`x` stands clear of each district's own features: the port's quay stacks, the yard's sheds (roofs at height 22), the reactor's conduits, the crown's wall (height 26). Each kind stands on a platform of its own of the height given in `flakHeight`: port 18, yard 24, reactor 12, crown 30.

## Seven pieces, one pull request each

Follow AGENTS.md for every piece: branch from `main`, a log entry in the same PR, all checks, review by a separate smaller agent, merge when `verify` is green, confirm the deploy. Each piece can be flown on its own.

### Piece 0 · The street is the same on every flight

**Why first:** a turret on Crown Gate's wall must stand on the wall. The avenue sways (`28 * sin(id * 0.42)`, `src/city.ts`), and block ids count from wherever the flight began, so a practice link and the full route show different streets at the same route time.

- `src/city.ts`: in `draw`, on the first call set `this.distance = routeTime * streetSpeed` in place of 0, and drop `originTime` (treat it as 0): `blockTime = (id * 96) / 62`. Route time is negative in the arrival, so check `scroll` uses a positive remainder: `((distance % 96) + 96) % 96`.
- `src/scenery.ts`: export `avenueAt(blockTime: number): number`, the avenue's middle in world x, linear between block edges as `frame(block)` has it: with `u = blockTime * 62 / 96` and `id = Math.floor(u) + 1`, interpolate from `28 * sin(id * 0.42)` at the far edge to `28 * sin((id - 1) * 0.42)` at the near one. Use it in `City.draw` too, so there is one formula.
- **Tests:** `avenueAt` is continuous across block edges and matches `frame` at v = 0 and v = 96. A recorded `City` draws the same street at route time 130 s whether it began at 0 or at 120.
- **Done when** screenshots of the Switchyard at 2:10 from the practice link and from the route's start show the same buildings.

### Piece 1 · Flak turrets, and everything the others share

- **New `src/ground-gun.ts`:** `GroundGunRules = BastionRules & { score: number }`, `flakRules`, and `stepGroundGun(gun, x, y, seconds, ship, rules, truce)`: calls `stepBastionGun` (`src/bastion.ts`), except that while `truce` is true a gun that is not yet charging only turns.
- **New `src/ground-script.ts`:** the types and script above; `groundEntries: readonly { time: number; kind: GroundKind; x: number }[]` in route seconds; `groundTruce(elapsed)` for rule 4, from `routeCurtains`; `groundScriptProblems(): string[]`, like `scriptProblems()`, for rules 3 and 4.
- **New `src/ground-unit.ts`:** `groundPlace(entry, age, drive, height, shipX)` returns `{ x, y, scale }` on the playfield: `worldY = -300 + (streetSpeed + drive) * age`, `worldX = avenueAt(elapsed - worldY / streetSpeed) + entry.x`, then `streetView(worldX, worldY, height, shipX)`. `scale` is `345 / (430 - height - worldY * 0.3)`, which sizes the hit area.
- **Art:** `drawFlak(ink, pose, base, gun, time)` in `src/ground-art.ts`, already written. `GunPose.aim` is a heading in the street's plane: turn the gun's screen angle into it by projecting two points, since the camera foreshortens. `charge` runs from 0 to 1 over the aim line, `recoil` from 1 to 0 over 0.12 s. A wreck needs a `wrecked` flag on `GroundPose` that draws every tone at a third of its brightness with no lamps.
- **New `src/handlers/ground-handler.ts`:** `GroundHandler implements EnemyHandler`, modelled on `BastionHandler`: one invisible sprite a unit from `makeActor()` (`beam(this, 0, -100, "raider").setAlpha(0)`), `step(seconds, { elapsed, previousElapsed, active }, context)`, `draw(ink)`, `reset()`, `owns`, `hitArea` (18 by 18 times `scale`), `hit`. A unit joins `actors` when its middle passes screen y = 0 and leaves them when destroyed or past y = 500. `active` is `untilBoss > 3`: no volley starts after that.
- `src/main.ts`: a `groundInk` at depth −1.39 (over the street and tall edge pieces, under every ship and shot), cleared and drawn in `update` beside the silos; the handler in `hitOrder` after `bastionHandler`, in `reset`, and left out of `crowdSample()`. The step goes after `bastionHandler.step`.
- `src/drones/drone-wing-state.ts`: `DroneContext.isGround(actor)`; `step` skips such actors when it looks for what a drone has touched. `main.ts` answers with `bastionHandler.owns(actor) || groundHandler.owns(actor)`.
- `src/phosphor.ts`: blasts `flak`, `tank`, `sam`, `gunboat`, `traincar`, near `striker` and `raider` in size, in `0xff7a4d`. The debrief lists them by these keys.
- `src/enemy-tuning.ts`: a `flak` entry with `flakParams`, so Tune shows it. Saved under `shmup.tuning` → `enemies.flak`; a save without it reads the defaults.
- `src/timeline.ts` and `scripts/build-tools.mjs`: list ground units in each pass.
- **Tests:** `ground-script.test.ts` (the script has no problems; each district but the valley has a unit on at least three quarters of its passes that have no heavy; the last enters over 8 s before the Super Warden). `ground-unit.test.ts` (scrolls with the street; `scale` grows down the screen; stays on the avenue as it sways). `ground-gun.test.ts` (fires on time; starts nothing in a truce; finishes a charge already begun). `ground-handler.test.ts` (joins and leaves the actors; takes 6 bolts; scores once; its wreck neither fires nor can be hit). `drone-wing-state.test.ts` (a drone over a ground unit is not hurt).
- **Done when** turrets stand on the Crown Gate's wall in the practice link, track the fighter, and can be destroyed.

### Piece 2 · Tanks

- `src/tank.ts`: `tankRules`, `tankParams`. A burst of 2 rounds along one heading: `GroundGunRules` gains `burst` and `burstGap`.
- **Art:** `drawTank(ink, pose, gun, roll)`; `roll` is the units driven, which runs the treads. Its hull is 44 by 31.
- **Tests:** drives 12/s faster than the street; tanks of one group never overlap (their hulls are 44 by 31, so 46 apart along the street or 33 across it); a burst is 2 rounds on one heading.

### Piece 3 · SAM vehicles

- `src/sam.ts`: `samRules`, and `stepSam(state, seconds, rules)`: `drive` → `raise` (0.9 s, stopped) → `launch` (2 missiles, 0.5 s apart) → `lower` (0.6 s) → `drive` for 3 s. Its first stop is 1.2 s after it enters. It launches only while its middle is above screen y = 260, so there is room for the climb, and starts no `raise` in a truce.
- `src/cruise-missile.ts`: `CruiseCourse` gains `seek?: { turn: number; seconds: number }` and `hp?: number`. `src/handlers/cruise-handler.ts`: a missile with `seek` steers its velocity toward `context.ship`, up to `turn` a second for `seconds` of its dive, turning its sprite with it; `cruiseX` serves only those without. It launches with `silo` set to the rack's place on screen.
- **Art:** `drawSam(ink, pose, { rack, spent, roll, time })`: `rack` is 0 stowed to 1 raised, with the feet planted; `spent` empties its tubes in turn. A missile leaves from the raised rack's mouths.
- **Tests:** the state machine's order and times; never more than 2 missiles from one vehicle in the air; a seeking missile turns no faster than its limit and flies straight afterwards; one aimed at a fighter that then moves 60 px sideways misses; destroying the vehicle while its rack rises launches nothing.

### Piece 4 · Gunboats

- `src/gunboat.ts`: `gunboatRules`; x weaves `12 * sin(age * 0.9)`, its heading following. **Art:** `drawGunboat(ink, pose, gun, time)`, 65 by 23, wake included.
- **Tests:** stays inside the channel (80 units either side of the avenue) at every moment, and clear of the other boat of its pass.

### Piece 5 · The armoured train

- `src/train.ts`: four cars `trainCarSpacing` (58 units) apart on the track at −12. **Art:** `drawTrainCar(ink, pose, car, gun, time)`. In order: the engine nearest the pilot, twin guns, cannon, twin guns. Each car is a unit with its own hit points; a wrecked car keeps rolling with the rest. The bonus of 1,000 comes once all four are down.
- **Tests:** the cars keep their distance; each is destroyed alone; the bonus comes once.
- **Done when** the train crosses the Switchyard's seventh pass without touching a silo battery.

### Piece 6 · Balance

- Record `npm run trace -- summary` before piece 1 and after piece 5. **Look again at the numbers if:** the most enemy shots at once pass 16 in any district (13 on 2026-12-29); or the weaving fighter's hits at weapon level 1 rise by more than half in any district.
- Then Edward flies each district with the full loadout and with the starting one.

## Risks, and what to check first

- **Too much at once.** Steady ground fire, empty-sky scouts and curtains all add up, and he found the route crowded only two days ago. The truces, the script and piece 6 are the guard. The first thing to thin is the script, then `interval`.
- **Weak weapons.** Units a starting cannon cannot kill in time stay and fire. If level 1 suffers, lower hit points before fire rate: he asked for pressure.
- **Reliance on missiles.** He said the route leaned on them too much. SAM vehicles are therefore one at a time, two missiles each, five vehicles or fewer on the route.
- **Frame time.** Everything is redrawn each frame, and the models are detailed: a train car is roughly 100 drawing calls. Check Tune's frame meter on the iPad with a train on screen.
