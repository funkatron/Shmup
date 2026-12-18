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

- [ ] Expose repeatable isolated encounters without altering campaign defaults.
- [ ] Test exact damage thresholds and reset on respawn for each enemy.
- [ ] Test hit flashes, projectile interception, terrain and high-speed swept collisions.
- [ ] Test guided/unguided missiles and laser penetration against multiple targets.
- [ ] Measure movement and firing cadence, then tune with owner feedback.
- [ ] Build, TypeScript, automated tests, independent agent review and iPad/controller playtest.

Depends on PR #6; retarget to main after that PR merges. No balance changes or executed test results yet.
