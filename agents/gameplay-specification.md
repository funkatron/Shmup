# Gameplay specification

Approved requirements recovered from design discussions; implementation status must be verified against main and browser playtests.

## Restoration checklist
- [ ] Missile radar (`src/missile-radar.ts`), replacing the crosshair 160 pixels ahead on Edward's instruction and art board picks of 2026-12-15: shown only with a missile chip; a cone from the nose that grows with missile level (radar power-up art board, 2026-12-15: A2 B3 C1): 20/30/40/50 degrees wide, reaching 40/50/60/70% of the playfield height, with a line that crosses it in 1.2/1.0/0.8/0.6 s and locks each enemy it passes over; several locks at once, held until the enemy is destroyed or leaves; a volley is shared among the locks in turn; spoken LOCK on the first acquisition (pre-rendered clip, `src/voice.ts`); unguided without a lock.
- [ ] Free and Defensive drones auto-target; other formations fire along each drone's facing without requiring a target. All drones fire together while the cannon is held (changed on Edward's instruction 2026-12-13, from independent automatic fire straight ahead). Free moves substantially slower; acquisition and turning gradual (50% reduction from prior baseline); Trailing follows ship history. One shot per second per drone, as one shared volley.
- [ ] Fighter-sized pulsing vector power-ups: M missiles, D drones, P cannon/pods; collision matches visible size.
- [ ] Controller detection hides touch controls; manual visibility toggle.
- [ ] Per-class kills and full animated mission debrief.

## Preserve integrated combat
Cannon 4 volleys/s, 1500 px/s, 5 degree spread, 59px bolts, twin nose barrels 14px apart, wing pods 21px out, 170% muzzle flash (`cannonRules` in `src/cannon-fire.ts`; from Edward's weapons tool run on build 9a18a99, 2026-12-15, replacing 6/s, 1200 px/s, 36px, 8px and 15px). Missiles 1/2/4/6 by level, a volley every 1.5s, 140 degree spread, 300ms ignition, 700px/s reached over 0.8s, 360 degrees/s turn after 0.1s of straight flight, 0.6s trails, +100% ignition exhaust (`missileRules` in `src/missile-flight.ts`; from Edward's weapons tool run on build d99a2ed, 2026-12-15, replacing 2/3/4/6, 0.84s, 90 degrees, 200ms, 400px/s over 0.18s, 180 degrees/s after 0.16s, 1.2s and +150%). Drone lasers 240px long (50% of the playfield), travelling 1800 px/s, one shot/s (`droneRules` in `src/drone-fire.ts`; from Edward's weapons tool run on build 9a18a99, 2026-12-15, replacing 70% and 960 px/s). Raider 6 HP, frigate 10, patrol 100, boss 600; Striker 2, Stalker 8, Bastion 8 (two 4-HP guns), Reaper 50. Boss and Bastion values changed on Edward's instruction on 2026-12-13, from 400 and 14 (two 7-HP guns). The patrol value was doubled from 50 after Edward's enemy behavior tool run on build e94c2e2 (2026-12-15); the hull cracks at 24 HP, the same share as before. Drawn widths (`src/encounters.ts`): scout 24, striker 24, raider 60, stalker 56, carrier 48, frigate 72; the scout, raider, carrier, frigate and Warden are filled hulls in the newer airframe style (`src/hull-art.ts`, approved by Edward on the [enemy redesign art board](https://claude.ai/artifact/VgV6jVGdtmN99E1CPjNh3a), 2026-12-13); the drawn width is the hull's, without engine flames, and the hit area is 85% of the hull's width and height, centred on it (Warden patrol 120 and Super Warden 300 wide). Strikers and stalkers keep their earlier hit proportions; roof guns keep 18 × 24 and the Reaper 80 × 44.6. Strikers fly their path 1.35 times faster (`defaultSpeeds`). The raider, stalker and frigate sizes and the striker speed come from Edward's iPad tuning run on build 0d24b09 (2026-12-13), up from 48, 48, 60 and ×1. Pacing (`src/encounters.ts`): the route opens with two light scout passes and adds the raider, carrier and frigate one pass at a time, reaching the full script on pass 6; after the valley fly-in, light scouts, then stalkers and roof guns, then the full script and the Reaper (route 190 s). Both changed on Edward's instruction on 2026-12-13. `?tune` can change sizes, speeds (0.75–2×) and join passes for a playtest on one device (`src/tuning.ts`); the defaults above stay the approved values. Valley towers and hangars take 50 HP from cannon (1), missiles (3) and drone beams (1 per beam), collapse over 0.8 s into rubble that does not block or cost points, and score 500 and 300; roof guns fall with their tower and score their own 400; pylons are indestructible (`src/valley.ts`, issue #26, Edward 2026-12-13). Preserve approved enemy art and attacks, 30% phosphor intensity, 800ms burn, 380ms persistence, 400s route and valley terrain.

## Verification
- [ ] Automated regression tests for targeting, timing, pickups and counters.
- [ ] CI and Copilot review check before merge.
- [ ] Confirm Pages deployment and public build SHA.
- [ ] Browser playtest; iPad Safari and controller checks separately.

## 2026-12-13 implementation notes (PR #10)

- Implemented pre-launch lock marking, on-field target eligibility and explicit lock invalidation on enemy defeat and encounter reuse.
- Manual deck visibility and controller auto-hide reserve the same layout space; manual override lasts until connection state changes.
- Mission debrief tracks ten enemy classes, successful shots by weapon (penetrating beams count once), pickups and received hits; opens after boss phosphor persistence.
- Automated geometry and visibility tests are not a substitute for actual branch playtesting. Baseline public build 27a00bc was played; local branch browser launch was blocked. See agent log.

## Frigate visibility and retreat

The frigate retains its 10 HP and 12-second encounter. It enters from above, patrols, and retreats upward during the final 1.2 seconds, with its full hull beyond the top boundary before retirement. Damage flashes must use an existing same-size texture; missing texture fallbacks must retain the base hull.

Raider: mirror orientation fixed for the duration of its seven-second pass; retreat above screen before reuse. Striker: entire squadron clears the selected edge before retirement. Surviving airframes leave continuously during the existing three-second boss approach, with regular encounters suspended. Intentional terrain impacts and destruction remain immediate; lock references are cleared at retirement.
