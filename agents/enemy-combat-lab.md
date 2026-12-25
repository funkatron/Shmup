# Enemy combat lab

## Source audit (weapon overhaul baseline)

Historical baseline from before the weapon overhaul, kept for context only. Do not tune from these values. Current durabilities are in [gameplay-specification.md](gameplay-specification.md) and `src/rules.ts`.

| Enemy | Durability in main.ts at the time | Intended at the time |
|---|---:|---:|
| Raider | One damaging hit | 4 HP |
| Missile frigate | One damaging hit | 6 HP |
| Patrol warden | 10 HP | 50 HP |
| Super warden | 192 HP | 400 HP |
| Scout | One damaging hit | Not specified |
| Carrier | One damaging hit | Not specified |

These are source observations, not executed tests. Preserve scout/carrier behavior until explicitly tuned. Do not silently alter campaign balance.

## First experiment

Use isolated encounters with the actual game simulation, not a duplicate combat engine. Select enemy, weapon upgrade level and fixed initial positions; restart deterministically. Start with stationary durability tests, then enable movement and attacks. Capture shots, hits, damage, time to kill and player hits. Compare cannon, missile and drone beam separately. Include mixed weapon runs only after individual tests pass.

## Verification checklist

- [ ] Expose repeatable isolated encounters without altering campaign defaults. *Partly (2026-12-25):* `npm run trace -- summary` flies each district and the Super Warden from its practice link, seeded and frame-stepped, at three set loadouts, and changes no default. It does not isolate one enemy at a time.
- [ ] Test exact damage thresholds and reset on respawn for each enemy.
- [ ] Test hit flashes, projectile interception, terrain and high-speed swept collisions.
- [ ] Test guided/unguided missiles and laser penetration against multiple targets.
- [ ] Measure movement and firing cadence, then tune with owner feedback. *Partly (2026-12-25):* the summary measures the peak number of enemy shots in the playfield, the hits a scripted fighter takes and the time to kill each patrol Warden and the Super Warden; see the baseline below. Movement, each enemy's own cadence and any tuning are still open.
- [ ] Build, TypeScript, automated tests, independent agent review and iPad/controller playtest.

Depends on PR #6; retarget to main after that PR merges. No balance changes yet. The first executed results are the combat summary below.

## Combat summary baseline (2026-12-25)

`npm run trace -- summary` is the "actual game simulation, not a duplicate combat engine" experiment above, for whole districts rather than single enemies. It runs the real scene in headless Chromium with a seeded `Math.random`, stepped by hand in 1/60 s frames, and prints the table with a header that states the method. [tools/trace/trace.mjs](../tools/trace/trace.mjs) flies the game and [tools/trace/summary.ts](../tools/trace/summary.ts) does the counting.

Of the first experiment's list, it captures time to kill and player hits, plus the peak count of enemy shots. It does not yet capture shots fired, hits landed or damage for each weapon, and it flies cannon, missiles and drones together, not one at a time.

**Measured values, simulated.** Seed 777, game code as of commit b3cafa6. These are not playtest results: no person flew them, and no hardware was involved.

- Each row starts fresh from the district's practice link and flies the whole district: 120 s for the Neon Port, 80 s for the others. The Boss row ends when the Super Warden is destroyed, so `<=240` in its sim s cell is a limit, not the seconds flown. Its peak and hits cover only the seconds until the kill (its kill s), which differ from loadout to loadout, so they do not compare with a district's or across loadouts the way the district rows do.
- Loadout N is cannon N, missiles N and N drones. Pickups are removed as they drop, so the loadout never grows and a lost drone is not replaced. Drones number N only at the start: they are lost in combat, and even the first Warden of a row can be fought with fewer or none.
- The parked fighter stays where it arrives (x 180, y 360) and holds the cannon and missile buttons. The weaving fighter holds the same buttons and flies left and right at full speed between x 75 and x 285, back every 2 s. Neither reacts to anything.
- peak is the most enemy shots and missiles inside the playfield in one frame; hits includes terrain hits; kill s is the seconds from each heavy target's arrival to its destruction. After `@` come the drones flying when the target arrived, then `-` and the drones left when the fight ended where some were lost: `5.5@4-2 5.5@0` is a first Warden met with four drones, two of them lost during the fight, and a second met with none. The two counts do not say when during the fight the drones were lost.
- The seed changes nothing in the table. The game's combat does not read `Math.random` today (only explosion debris in `explode()` in `src/main.ts` and the sound in `src/impact.ts` do), and seeds 777 and 20261225 print the same table. Every cell is therefore one flight, a single sample with no spread: identical tables across seeds say nothing about how robust a number is. For a spread, vary the weave's reach or where the fighter parks.

```text
Parked fighter
row           sim s  heavy target  | loadout 1                           | loadout 2                          | loadout 4
                                   | peak  hits  drones  kill s          | peak  hits  drones  kill s         | peak  hits  drones  kill s
Neon Port       120  -             |   10    49       0  -               |    6    31       1  -              |    5    12       1  -
Switchyard       80  patrol Warden |   17    95       0  26.9@1-0 26.7@0 |   17    76       0  9.1@2-1 12.3@0 |   13    39       0  3.7@3 5.4@1-0
Lower Valley     80  -             |   18    85       0  -               |   18    75       0  -              |   14    50       0  -
Arc Reactor      80  patrol Warden |   27   125       0  30.8@1-0 27.1@0 |   26   121       0  9.3@2-1 12.2@0 |   22    99       0  5.5@4-2 5.5@0
Crown Gate       80  patrol Warden |   22   136       0  28.5@1-0 31.0@0 |   25   131       0  9.2@2-1 14.8@0 |   22   104       0  5.5@4-2 5.5@0
Boss          <=240  Super Warden  |   11     8       0  80.1@1-0        |   11     2       2  35.7@2         |   11     1       4  16.8@4
terrain hits within hits: Lower Valley 20, 14, 7

Weaving fighter
row           sim s  heavy target  | loadout 1                           | loadout 2                          | loadout 4
                                   | peak  hits  drones  kill s          | peak  hits  drones  kill s         | peak  hits  drones  kill s
Neon Port       120  -             |   11    14       0  -               |    6     3       0  -              |    3     0       2  -
Switchyard       80  patrol Warden |   18    32       0  24.7@0 24.9@0   |   15    25       0  6.7@2-1 9.4@0  |   12    13       0  3.0@3-2 3.8@0
Lower Valley     80  -             |   19    43       0  -               |   18    34       0  -              |    7     9       1  -
Arc Reactor      80  patrol Warden |   29    31       0  30.0@1-0 26.6@0 |   27    45       0  7.0@2-1 9.4@0  |   24    33       0  3.0@4 3.7@0
Crown Gate       80  patrol Warden |   23    45       0  29.5@1-0 33.0@0 |   26    50       0  6.5@2-1 12.0@0 |   23    27       0  2.9@4 3.7@0
Boss          <=240  Super Warden  |   11    22       0  97.3@1-0        |   11     9       0  44.8@2-0       |   10     2       3  17.6@4-3
terrain hits within hits: Lower Valley 20, 17, 6
```

**Read with care.** Most kill times are not full-loadout figures. At loadout 4, only three fights keep all four drones throughout: the parked fighter's Super Warden, and the weaving fighter's first Warden in the Arc Reactor and in Crown Gate. Every second Warden is fought with no drones, except the parked Switchyard's at loadout 4, which is met with one that is then lost. Quote a kill time with its drone count. The game's starting loadout (cannon 1, no missiles, no drones) is weaker than loadout 1 here and is not measured. Apart from the valley's terrain-hit score penalty, a hit costs the fighter nothing today, so the hit counts measure exposure, not survival. Re-run the command after any change to enemies, weapons or the route; the numbers above go stale with the code.
