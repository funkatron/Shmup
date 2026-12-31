# Roadmap

A full review of the game against the PC Engine and Genesis shooters is in [game-review-2026-12-25.md](game-review-2026-12-25.md) (Edward's goal, 2026-12-25). Its section 6 proposes milestones M0 to M6 that extend the phases below, and its section 7 lists eight decisions, which Edward answered on 2026-12-25: three lives; drones as armour in every formation; 0.1.0 at the end of M0; a fixed 1/60 step after an iPad feel check; Glass Meridian split at the valley into two stages of four to five minutes; synthesized, pre-rendered music; six stages; and a hit-radius slider with a speed control trial. The milestones themselves are not yet scheduled.

Sequenced from the review of the local tree on 2026-11-26. Do not start a later phase to avoid the exit check of an earlier one. Do not merge or deploy without authorization.

## Phase 0 · Make both diffs real

The game changes land on `controller-flight`. The Pages workflow change lands on `publish-triggering-commit`, opened against `main`.

- Commit the game, tests, docs, and favicon on `controller-flight`.
- Check the workflow edit out on a normal `main` working tree and commit it there. `cancel-in-progress` is true, and a `workflow_run` checks out `github.event.workflow_run.head_sha`. Manual dispatch still checks out `controller-flight`.
- Open the two pull requests. Do not merge them in this phase.

Exit: both diffs are on branches a fresh clone can see, and `git worktree list` no longer holds the only copy of the workflow.

## Phase 1 · Draw the city once per frame

`simSlices` can call `advance` three times per displayed frame, and `advance` redraws the city every time. On a slow iPad that multiplies the work that made the frame late.

- Keep the time remainder.
- Run `City.draw` once per displayed frame. Substep shots, enemies, weapons, and the clock.

Exit: a forced 100ms hitch still advances about 100ms of combat, and the city is drawn once. The existing slice tests still pass, with a test that the render step is separate from the sim step.

## Phase 2 · iPad playtest

One session on iPad Safari with the Lite 2, after phase 1. Record it in `agents/log.md`.

- Cannon rest after four shots.
- Warden hits against the drawn hull.
- The chip that arrives once the cannon is full.
- Crown Gate behind boss practice, and the `SUPER WARDEN` label after the arrival.
- Whether a busy Neon Port pass holds frame time.

Exit: the log says which of those felt right, and names the commit on screen.

## Phase 3 · Authorize 0.1.0

Recommend `0.1.0` only if phase 2 did not send a feel change back. Bump `package.json` when authorized. The header already shows the commit and the build time beside the version.

Exit: the version, the log, and the running build agree.

**Done.** Edward authorized 0.1.0 on 2026-12-25, after confirming the controller's buttons on the iPad. The notes are in [CHANGELOG.md](../CHANGELOG.md).

## Phase 4 · Tests that run on push

`npm test` passes locally and does not run on a push. `.github/workflows/preview-branch.yml` only echoes.

- Run `npm test` and `tsc --noEmit` on the push that requests the playtest.
- Add scene checks for two behaviors that are still untested: a patrol Warden increments the Wardens stat when its 100 HP reaches 0, and a reserve banks only when cannon, missiles, and four drones are all full.

Exit: a red test fails the playtest signal, and those two behaviors fail a test if they regress.

## Phase 5 · City cost, only with numbers from phase 2

If the iPad pass holds frame time, stop. If it does not, profile `City.draw` and cut the per-frame allocations in that function. This does not wait on phase 6's splits.

Exit: either the log says the city is fast enough, or a measured change drops iPad frame time without a new stage or a new control.

## Phase 6 · Split the rest of `main.ts`

Edward's direction (2026-12-17, reaffirmed 2026-12-18): break `src/main.ts` into small parts, with behaviour unchanged at every step. This runs alongside the other phases rather than after them.

Done:

- steering input
- the encounter table and tuning
- every enemy kind's state, frame step, hits, hit area and lock brackets ([enemy-handlers-plan.md](enemy-handlers-plan.md))
- the drones: the formation strip, the drone wing and the drone beams, now in `src/drones/` ([drone-split-plan.md](drone-split-plan.md), PRs #118–#120)

`main.ts` is about 1,670 lines.

Still in `FlightScene`, as the next candidates:

- **Expansion airframes:** `drawExpansionAirframes` draws the strikers and stalkers. It was listed under the drones but belongs with the enemy art, so it moves with the effects.
- **The fighter's weapons:** missile launch, lock picking, the lock overlay, cannon pods and the enemies' shots.
- **Effects:** explosions, blasts, bursts, hull flashes and ground shadows.
- **The page around the game:** pause, the stats debrief, controls, pointer binding and the demo.
- **The frame loop:** `advance`, about 360 lines, read down to the frame order.
- ~~**The opening:** the valley fly-in.~~ Taken out on 2026-12-28.

Each area follows the enemy handlers' method:

1. Write a plan in `agents/` first.
2. Ship one PR per piece, with all seeded traces identical before and after.
3. Add unit tests for whatever moves, so a behaviour no longer needs the scene to be tested. The phase 4 behaviours (chip pickup and reserve banking, patrol Warden death) are the first to reach that way.
4. Merge when green.

Exit: `main.ts` holds only the scene's wiring and the frame order, and each moved area has tests that fail if it regresses.

## Phase 7 · Impact synth

`src/impact.ts` is 350 lines of synthesis, mute memory, and Safari unlock. Rewrite it when a cue is wrong in a playtest, or when a test needs a profile without an `AudioContext`. Split along the cue groups the tests cover: hulls, projectiles, and the one-shot cues. Keep the mute key `shmup.muted` and the silent buffer that unlocks Safari.

Exit: the changed cues have tests at the sample level, and a playtest note says the cue that prompted the work is fixed.

## Phase 8 · Touch redesign

The bottom deck and the one-finger playfield drag stay as they are through the Lite 2 session. Redesign touch when phase 2 says the deck is out of reach, the drag fights the deck, or a session is played with no controller. Keep the header, the playfield, and the deck in the same three rows. A control that appears must not move Pause, sound, or the score.

Exit: the log names the reach or conflict that prompted the change, and the same three bands are still there at iPad size.

## Phase 9 · Second stage

Glass Meridian remains the only stage until `0.1.0` is authorized and phase 2 kept its feel. A second stage is a new route beside `src/meridian.ts`, with its own city landmarks and its own boss clock, using the chip, cannon, and Warden rules already in `src/rules.ts`. It does not add another chain of encounter conditions inside `FlightScene`.

Exit: the new route has a playtest entry in the log, the first stage still boots unchanged, and the shared weapon rules still pass their tests.

## Gameplay redesigns

These come from Edward's playtests and do not wait on the phases above. Each is tracked as an issue and is designed before it is built.

- Missile lock ([#22](https://github.com/meadestreet/surrender/issues/22)): the small crosshair rarely locks a target before the cannon destroys it. Settle how locks are acquired before multi-lock ([#16](https://github.com/meadestreet/surrender/issues/16)).
- Strikers ([#23](https://github.com/meadestreet/surrender/issues/23)): small, fast interceptor craft, possibly with new art.
- Destructible buildings ([#26](https://github.com/meadestreet/surrender/issues/26)): valley towers, hangars and pylons take 50 HP and collapse with an animation. Decide which kinds break, what they leave behind, and whether their Bastion guns fall with them.
- Pacing ([#57](https://github.com/meadestreet/surrender/issues/57)): sometimes too many waves arrive at once, and Surrender should not become a bullet-hell shooter. Space them out. Edward's ideas: other enemies avoid a Warden on screen out of fear, and a somewhat longer route is fine. The fear is designed ([#57 comment](https://github.com/meadestreet/surrender/issues/57#issuecomment-7829752748); Edward, 2026-12-18): while the patrol Warden is on screen, other enemies bend their paths away from it and hold fire when near it, the fixed roof guns hold fire too, and the curtain gates pause ([answers](https://github.com/meadestreet/surrender/issues/57#issuecomment-7843564706)). It is built after the drones and the fighter's weapons are split out of `main.ts`. Also weigh a limit on what can be on screen at once, and keeping heavy types out of the same pass. Measure the busiest moments first.
- Section transitions ([#58](https://github.com/meadestreet/surrender/issues/58)): the changes between route sections are very abrupt. Building colours already blend over about 11 s at a district border, but landmarks, valley terrain and the enemy roster switch at once. Options to weigh: a mixed crossing zone of both districts' landmarks, a gateway to fly through, a combat breather around each border (with #57), a district title card, a softer light or haze blend, and easing the valley's drop and climb. Edward (2026-12-16): the scenery at district borders is what feels abrupt; design the mixed crossing, combat breather, gateway, and title card or haze.
- Weightier explosions ([#199](https://github.com/meadestreet/surrender/issues/199)): Edward (2026-12-28) likes M.U.S.H.A.'s "substantial thud noises", in the explosions most of all. Likely cause of ours sounding light: their tone is too low for the iPad's speakers.
- Cloaked Reapers ([#200](https://github.com/meadestreet/surrender/issues/200)): Edward (2026-12-28) wants them to slide in slowly, nearly invisible, "sort of like in the movie Predator", then fade in fast just before they attack.
- Music ([#201](https://github.com/meadestreet/surrender/issues/201)): Edward (2026-12-28) would start from his own songs as Dead Agent, played in loops as a tracker would, so the music can change with the action. This reopens the choice of 2026-12-25, songs rendered once into looping buffers. **Done:** built from "Subsystem" and settled on 2026-12-31. "Order Disorder" is saved for a second stage.
- Fewer enemies at once ([#203](https://github.com/meadestreet/surrender/issues/203)): Edward (2026-12-28) finds the later districts crowded, so that a patrol Warden can open beneath him unnoticed. He wants waves spaced out, an entrance for every heavy enemy, and ground enemies at the sides and on the city floor. The issue holds measurements by district and weapon level. **Done:** closed by Edward on 2026-12-31.
- Cruise missiles ([#204](https://github.com/meadestreet/surrender/issues/204)): Edward (2026-12-28) wants the missile curtains to be destructible with the cannon and beams, "kind of like Life Force, where you have to shoot through walls". **Done:** closed by Edward on 2026-12-31.
- Difficulty that adjusts to the player ([#243](https://github.com/meadestreet/surrender/issues/243)): Edward (2026-12-28) wants a note kept of how Zanac sent more to a player doing well and less to one struggling. Not designed.

## Controls and tools

- Keyboard controls ([#49](https://github.com/meadestreet/surrender/issues/49)): a first key map is built (arrows or WASD, Z/X/C or J/K/L, P to pause). Edward has not yet agreed the keys.
- Pylon redesign ([#47](https://github.com/meadestreet/surrender/issues/47)): make the indestructible pylons read as something other than a building, such as a spear into the sky. Built as Edward's picks (energy gate, cold white, slow pulse); awaiting his playtest.
- Change ship speed while playing (Edward, 2026-12-18): let the player raise or lower the fighter's speed in flight. Today it is fixed at 210 px/s (`flightSpeed` in `src/steering.ts`, shown in the header). Not yet designed. Open questions for Edward:
  - Which control changes it on the Lite 2, on touch and on the keyboard.
  - Whether it steps through set gears or slides smoothly, and over what range.
  - How the current speed shows on screen.
  - Whether the choice persists between runs.
  - Whether the demo flight and the seeded traces stay at 210 px/s.
- Debug overlay in tune mode ([#48](https://github.com/meadestreet/surrender/issues/48)): a first "Show hit areas" switch is built. Still open: muzzle and rail positions, radar range, and labels.

## Title screen, menus and attract mode

Edward (2026-12-25): build out a title screen, with a way to choose settings and test modes, and a demo mode like an arcade cabinet's. The arcade term is **attract mode**: the title, a self-playing demo and the high score take turns until someone presses Start. Not started, and not yet designed.

**Planned in [m3-plan.md](m3-plan.md)** (2026-12-31), with Edward's first answers.

*Proposed place:* milestone M3 (shell and session flow) in section 6 of [game-review-2026-12-25.md](game-review-2026-12-25.md). M3 already holds the title. This adds the settings and test menus, and brings attract mode forward from M6, where the review had it as optional. It needs M1's run state (piece 4), action map (piece 6b) and save module (piece 7), and M2's way to lose a run.

| Part | What Edward asked for | What exists today |
|---|---|---|
| Title screen | A title before the flight | The page boots straight into the arrival |
| Settings | Chosen from the title | Sound and Full screen in the touch deck, which is hidden while a controller is connected |
| Test modes | Chosen from the title | The controller test page (`controller.html`), Tune (`?tune`), and practice flights by link (`encounter`, `loadout`) |
| Controls screen | "Building in the controller maps so that you can see what keys to hit" *(2026-12-28)* | The README's table, and hints on the touch deck. `src/actions.ts` knows each controller's layout, so the screen can show the buttons of the one in his hands |
| Attract mode | A demo that runs as in an arcade | `?mode=demo`, a flight with control lessons, opened by the Watch demo link |

Questions for Edward when M3 is planned:

- Which settings belong in the menu.
- Which test modes to list, and whether they are always shown or sit behind a service menu.
- What attract mode shows, how long the title waits before it starts, and whether the control lessons stay in it or become their own choice.
- Whether a playtest link with `encounter` or `loadout` skips the title. *Proposal:* yes, so the links keep working as they do now.

Known constraints: every menu has to work from the Lite 2 alone, and from touch. Sound cannot start in Safari until the player touches the screen or presses a key, and a controller press may not count, so attract mode may have to run silent. The playfield font has only A-Z, 0-9, + and -.

Exit: M3's check in the review (title, play, lose or clear, tally, title, play again, with only the Lite 2), plus: a setting and a test mode can each be opened from the title, and the title left alone starts attract mode, which any button ends.

## Marketing site

Edward (2026-12-20): Surrender will get a marketing site, built by the Meade Street [marketing sites guide](https://github.com/meadestreet/meadestreet-handbook/blob/main/marketing-sites.md). That guide is the single copy of the shared rules, so link to it rather than copying from it. Not started, and not yet listed in the guide's product site plans table.

What the guide fixes for every site:

- **Company:** sold by Meade Street LLC, speaking as the company with no personal name and no street address.
- **Domain:** each product has its own domain, with the site at the root. Edward buys domains in Cloudflare; Claude cannot.
- **Hosting:** static HTML and CSS, no build step, on Cloudflare Workers Static Assets with Workers Builds. The site has its own repository, started from `meadestreet/project-template`.
- **Mailing list:** one Buttondown list for all products. There is no social media.
- **Design:** visual first and led by typography. Every page and block is drawn on art boards with options before any code.
- **AI disclosure:** one plain line naming the real hardware the game was tested on.

Steps, one PR each, in the guide's order:

1. Product intake: one batch of multiple-choice questions to Edward. Answer from this repository first: the name, the iPad and Lite 2 hardware, English only and the license. The answers go into a site plan, `agents/surrender-site-plan.md`. Done when the domain is chosen and the prices are either set or "coming soon".
2. Create the site repository, connect the domain, then the art boards.
3. Build the page skeleton, then the copy pass, signup form, real assets and share preview.
4. Go live on Edward's OK.

Not yet. Edward (2026-12-20): the game is very much alpha. Start only when Edward says so. The hero clip and proof block also need real iPad footage.
