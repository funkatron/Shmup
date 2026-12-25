# Surrender: review against the PC Engine and Genesis shooters

Review date 2026-12-25, of commit `02682d3`. Nine review passes each covered one area. A second, adversarial pass checked each one against the code, and a final critic checked this document; its corrections are applied. Numbers marked *simulated* come from headless Chromium with a scripted fighter, not the iPad. The era figures come from memory, not research: treat them as ranges to tune against. The test suite, lint and type check were not re-run for this review; the 660-test figure is from the log.

## 1. Verdict

Surrender is one well-made encounter, not yet a game. The parts a player touches are good: movement, cannon feel, the missile radar, the drone wing, the vector look and the telegraphing of heavy attacks. Several meet the era's standard already.

What is missing is everything that gives those parts a purpose. The fighter cannot be hurt, so nothing can be lost and no enemy number can be judged fair or unfair. There is one stage, one boss, no music, no title, no game over and no ending. From 1:30 to 7:20 the route plays one script template over changing scenery. The boss is the easiest part of the stage: at full power it dies in about 17 seconds (*simulated*), and in its first phase a fighter that stays still is never hit.

Against a seven-stage, 35-minute classic this is roughly one seventh of the stages, about a third of a roster, and none of the soundtrack. The distance is mostly content and structure, not craft. The code is disciplined enough to close it, but it is built as one stage inside one scene, and that has to change before content is added.

## 2. Scorecard

| Area | Today | Era standard | Gap |
|---|---|---|---|
| Player and weapons | Three tracks, six drone formations, strong feel; no damage, lives, panic resource or speed control | Weapon growth tied to a survival system; one hit matters | Far (tools close, loop absent) |
| Enemies and bosses | 8 regular kinds and 1 mid-boss on about 5 hull shapes, 1 single-hit-box boss | 20 to 35+ kinds, a multi-part boss and usually a mid-boss per stage | Far |
| Stages and content | 1 stage, 7:20, one script template, 1 set piece | 6 to 10 themed stages of 3 to 6 minutes, authored waves | Far |
| Visuals | Coherent vector identity, 3-layer parallax, scaled explosions; little ceremony or impact feedback | Distinct stage looks, hit feedback on everything, boss ceremony | Close |
| Audio | 16 synthesized effects, 7 voice clips, one gain node, no music | 12 to 20 tracks, 30 to 60 effects, a priority mix | Absent (music); far (effects) |
| Game structure | Boots into flight; ends on a web panel; one high score | Title, stage card, tally, game over, continue, options, ending | Absent |
| Controls and feel | Era-correct digital movement and autofire; variable step sizes; pad cannot restart | Locked 60 Hz step, everything reachable from the pad | Close |
| Technology | 660 tests, strict TypeScript, seeded traces; about 412 kB gz of script (Phaser 330, game 65, tuning 16); one stage in one scene, no pooling | Not an era measure; needs stage data, run state, frame budget | Far for scale-up |

## 3. What is already strong and must be kept

- **Movement.** Full speed on the first step, dead stop on release, normalised diagonals, D-pad priority (src/steering.ts:9, 30-39, 55-68). The 1.47 s crossing is inside the era's range. Edward on the Lite 2: "Working great".
- **Cannon feel.** Bolts cross the field in 0.32 s, autofire at 8 volleys a second, swept collision (src/cannon-fire.ts:10-12; src/rules.ts:90-102).
- **The drone wing.** Six formations, per-drone health, reserves and the Defensive shot-interception guard (src/formation-hud.ts:5; src/drone-fire.ts:15-32). The Defensive guard and per-drone health are the game's own ideas. The formation set itself follows one studied game closely: see 4.9.
- **The missile radar.** Range, cone and pulse rate grow with level; volleys split across locks (src/missile-radar.ts:22-27).
- **Warden fear.** Lesser enemies bend around the mid-boss and hold fire near it (src/warden-fear.ts:17-47). Edward: "It looked great".
- **Telegraphing and bullet style.** Heavy attacks have tells of 0.5 to 2 s (src/frigate.ts:25; src/reaper.ts:36; src/super-warden.ts:24, 36). Fire is sparse and mostly aimed; *simulated* peaks were 20 to 27 shots on screen, which fits the not-a-bullet-hell decision.
- **The look.** Filled hulls, additive light, a size ladder from 24 px to 300 px, three parallax layers with movers (src/beam.ts:187-191; src/scenery.ts:13-24). In the *simulated* playthrough each district could be named from one screenshot.
- **The opening 90 seconds and the Lower Valley.** A real teach-then-add ramp (src/encounters.ts:81-90), and the one section where terrain, ground targets and a new enemy arrive in stages.
- **Engineering habits.** Pure rule modules with tests, seeded traces as the refactor gate, most values named and on a slider (a few literals remain in the scene, such as chip fall speed and the two scroll speeds), guarded high-score rules (src/high-score.ts:10-42).
- **Audio craft.** Lo-fi synthesis that suits the look and costs no download, with a thorough Safari unlock for touch and keyboard (src/impact.ts:277-336).

## 4. The gaps, by area

Items marked **Q** touch a settled decision and are questions for Edward, not recommendations.

### 4.1 Player and weapons

**No survival model (critical).** A hit only counts, bursts and plays a cue (src/main.ts:1563-1567, 1687-1697). The only cost is 250 points per valley obstacle (src/valley.ts:19-24). There are no lives, death, respawn, invulnerability window or game over. In the *simulated* playthrough a poor scripted pilot took 101 hits and cleared the stage. The standard is one hit that matters, softened by one layer, with instant respawn and partial power loss in the better console originals. *Recommendation:* design this next, on an art board, before more content. It must exempt the scripted fly-in and respect the Invulnerable switch. **Q:** which model (section 7, question 1).

**Enemy hulls pass through the fighter (major, depends on the above).** No handler tests the fighter against a hull, while drones do take contact damage (src/drones/drone-wing-state.ts:186-191). Decide contact damage with the damage model. The 300 px boss, roaming Wardens and the steering-locked fly-in need safe rules, so this is not a small job.

**Hit circle is 32 px across on a 52 px ship (Q).** The radius (src/fighter-shape.ts:42) is a recorded decision not yet played on hardware. It cannot be felt until hits cost something. Two traps before changing it: the same constant also drives terrain collision, the Defensive ram radius and pickup reach (src/drone-fire.ts:30; src/fighter-shape.ts:44), and enemy shots are point-tested once per step, so a small circle can be skipped by a 350 px/s shot at low frame rates (src/enemy-shot.ts:28-29). *Recommendation:* split the constants with identical traces, sweep enemy shots, add a Tune slider, then let Edward choose by feel.

**Tapping beats the approved cannon rate (defect).** See section 5.

**No panic resource; no speed control (Q for both).** The pad reads the stick, the D-pad (buttons 12 to 15) and only four other buttons: 0, 2, 3 and 9 (src/steering.ts:11, 30-36; src/main.ts:510-513, 876, 929). So there are free buttons for both. Speed change is already on the roadmap as undecided (roadmap.md:120-125). The stick is digital by design, so it cannot stand in for a slow gear. One option that fits the game's own systems is spending a banked reserve drone as a shot-clearing pulse. Offer both as options with the damage model. Neither has been checked against one-finger touch play, where a drag already fires cannon and missiles together (src/main.ts:873, 927).

**Power-up economy runs out early.** Eleven chips fill all tracks; 39 carriers fly the route; a chip-chasing player is full at about 2:00 to 3:20 of 7:20. After that a chip is 50 points and an uncapped reserve drone (src/main.ts:722-731). Only one pickup can exist at a time (src/main.ts:266, 1523-1533). *Recommendation:* make drops part of stage data (a chip budget per section), move pickups to their own module, cap reserves, and give surplus chips a rising bonus. A cycling chip would change the settled fixed-cycle rule, so that part is a **Q**.

**Drones as armour or as weapons (Q).** Drones remove shots within 10 px in every formation (20 px in Defensive), and a lost drone is replaced at once from uncapped reserves (src/enemy-shot.ts:20; drone-wing-state.ts:104-107). Under any lives model that is a second health pool.

**Scoring is flat and inverted.** A 100 HP Warden pays 400; a 1 HP carrier pays 500. In a *simulated* full-loadout run scouts supplied 44% of the score, six Wardens 1.5% and the boss 6%. There is no flight bonus, tally bonus or extend. *Recommendation:* re-base values on durability and threat, add a whole-flight bonus and a tally, add extends once lives exist. The kill scores are not recorded as Edward's own values, but they are a gameplay change and need his OK.

**Lower priority, verified as optional.** One cannon type and a narrow level-4 column (about 59 px at range) are below the benchmark, but three tracks plus formations is a fair answer and the parallel-lane design is settled. The conflict-free part is making higher levels look and sound bigger: bolt art and cue are identical at every level (src/main.ts:797-812, 920). Auto-fire on lock is Edward's own choice, so any charge or salvo idea is a **Q** for issue #22.

### 4.2 Enemies and bosses

**Roster.** There are eight regular kinds, the patrol Warden as the one mid-boss, and the boss (ten ids at src/enemy-tuning.ts:16-29). They share about five hull shapes: strikers and stalkers use the raider hull for their collision and flash (striker-handler.ts:104; stalker-handler.ts:92), and the patrol, the boss and the Reaper all use the warden texture (src/hull-art.ts:15; patrol-handler.ts:37; boss-handler.ts:236; reaper-handler.ts:99). A fair norm is 20 to 35 kinds across a game. Missing roles: ground turrets outside the valley, rear attackers with a warning marker, contact threats, shootable or homing projectiles, pre-flashed lasers. *Recommendation:* give striker (#23), stalker and Reaper their own hulls first, then add three to five kinds per new stage.

**The boss (critical).** One hit box (boss-handler.ts:243-245), a 22 px sway, a fixed attack rotation, and a beam that always sweeps the same way (src/super-warden.ts:93-97, 175-176). It can be damaged during its entrance. *Simulated:* dead in 17.1 s at full loadout with 200 HP gone before its first volley, 135.9 s at level 1. With six shots the aimed fan never sends one down the aim line, so a parked fighter took 0 hits in 60 s of phase 1 (super-warden.ts:107-114). There is no time-out. Hits taken per district by a non-dodging fighter were 2, 5, 10, 25, 30, then 5 at the boss. *Proposal, in order:* entrance immunity; an odd-count or direct shot with a test; a minimum time per phase; then a small part system (the crack art already names left wing, both wings, core at src/hull-art.ts:307); then re-measure HP against a 60 to 90 s target. **Q:** the 1000 HP, the six-shot fan and the entrance are all values Edward tuned by playtest (src/super-warden.ts:27-28), so every step here needs his OK.

**Durability against the power curve (Q).** Player damage spans about 8 to 1 between starting and full loadout. *Simulated* at full power a patrol Warden died about 2.8 s after arriving, half of that its entrance. The approved durabilities describe one point on the curve. Re-tune after the damage model fixes the expected loadout.

**The patrol Warden never leaves.** It has no exit (src/patrol-warden.ts:84-103). While it lives, curtains are skipped and later Wardens cannot arrive. *Simulated*, unshot: on screen for 231.8 s of 440 s, and four of six arrivals skipped. The valley fly-in also deletes it mid-fight with no retreat (src/main.ts:941-960). *Recommendation:* a stay limit with a visible exit, and reuse the pre-boss retreat before the fly-in. Fear rules stay.

**Tells and projectiles.** The raider fires a 350 px/s shot with no wind-up from as low as y=265, and its fire clock runs while it is dead (src/raider.ts:18-30; raider-handler.ts:70-72). The patrol fan has no warning. Only two straight-line projectile kinds exist (src/enemy-shot.ts:14-17). *Recommendation:* one shared muzzle tell for mid-weights, a default hold-fire distance, and a shootable slow-homing missile for the frigate.

### 4.3 Stages and content

**One stage (critical).** src/meridian.ts:13-98 is the only route. **Q:** the roadmap holds a second stage until 0.1.0 (roadmap.md:100-104).

**One script template (critical).** 31 of 44 passes return the full roster (encounters.ts:96-124). There are variants: no stalkers before the valley, a patrol in place of the frigate on six passes, curtains at 0, 1 or 3 per pass, twin Reapers before the boss. But no district outside the valley owns an enemy or a path. Strikers and stalkers relaunch on private 12 s clocks against the 10 s pass clock (src/striker.ts:41-43; src/stalker.ts:41-49), which is the likely cause of "three types crossing at once". Difficulty is back-loaded: about 80% of *simulated* hits fell in the last 2.5 minutes, the same passes where the iPad logged 35 to 47 fps.

**Pacing.** One true breather in 440 s (the fly-in), plus partial ones around each Warden. District borders are a colour blend and a hard rules switch (src/city.ts:26-37), which is Edward's own issue #58. The old traced style drew a gateway at borders that the filled style dropped (city.ts:164-167, 187-206), so part of the fix is a port. Scroll speed is two literals, 62 and 104 px/s (city.ts:71; valley.ts:16).

**Set pieces and terrain.** One set piece, mostly a cutscene. Terrain and ground guns exist for 70 of 440 s. Up to 56 near-identical curtains are scheduled.

*Recommendation:* author waves as timed events, give each district something of its own, add quiet beats with a name card and a carrier at each border, add a scroll track, and make the curtain Switchyard's signature. Any new set piece needs a frame-budget check first; prototype in Neon Port or Switchyard, where there is headroom. **Q:** this replaces the approved pass table in representation, and whether to keep 7:20 or split the route is Edward's call (he accepted a longer route, log.md:1915-1919). While a mid-boss is present, thin the roster; do not empty it, or fear has nothing to show.

### 4.4 Visuals

**Ceremony and impact.** The boss death is one large blast (128 rays, 4.8 s, src/phosphor.ts:14) with no chain, and the scene freezes on the killing hit (section 5). There is no boss warning. The only camera shake in the game is for buildings (src/main.ts:1519-1520). A hit on the fighter uses the same burst as a chip pickup. Under sustained fire the boss hull is permanently white, so its crack stages are never seen (src/main.ts:1199-1203). *Proposal:* a hit and death sequence designed with the damage model; a small impact table per blast class; flash the boss only at stage changes or on the core. Any hit-stop must be render-side so traces do not change. **Q:** shake, hit-stop and the boss flash all change visuals Edward tuned by playtest, and the specification requires damage flashes (gameplay-specification.md:36).

**Enemy fire readability.** The bullet is an 18 px hollow additive outline with no animation (src/beam.ts:124-127). Its pink-magenta family is shared with Neon Port's accent, the HUD labels, the enemy missile, the boss guide lines and the raider's edge. The muzzle flash is drawn above enemy shots at the nose (src/main.ts:914-918). Traced sprites, including the fighter and every bullet, are baked at 3x while the iPad renders at x4 (src/beam.ts:18-21), so they are the softest things on screen. *Recommendation:* one palette module with reserved roles, a filled bullet with a dark keyline, enemy fire above all player effects, and traces baked at the render scale. Edward once found the magenta shot visible; that predates filled scenery. Show options on an art board.

**The fighter (Q).** It is a static hollow outline among filled enemies, with no bank, flame or shadow in play (src/beam.ts:103), and strikers share its cyan. The lambda-wing design is approved; fill, roll animation and colour separation are the proposal.

**Smaller items.** The boss texture is the patrol's, upscaled 1.56x. Only stalkers cast a shadow. Level-ups and large scores have no on-screen event. Later stages should not reuse the dark-city formula.

### 4.5 Audio

**No music (critical).** No sequencer, loop or music asset exists. For the current stage the need is four pieces: stage theme, boss theme, clear jingle, warning sting. A seven-stage game needs 14 to 18. Composition, not the engine, is the real cost. **Q:** approach and composer (question 6). A third option the first pass missed: write songs as tracker data, render each once into a buffer, and loop it. That stays synthesized, loops without gaps and survives frame stalls, at a memory cost.

**No mix structure.** Every source feeds one gain set to 0 or 1 (src/impact.ts:282, 294-295). There are no buses, limiter, voice cap, priority or held sounds, so the boss beam sweeps in silence. Build buses and a loop path before music.

**Coverage.** 16 effects against 30 to 60. Non-lethal hits on a 100 HP Warden are silent; curtain warnings have no sound; cannon and missiles sound the same at every level; the boss dies with the carrier sound. Nine enemy classes share three explosions and one firing sound.

**Unverified on the device.** Measured from the code at 48 kHz, the carrier-class explosion (used for the boss, Reaper and buildings) has 51% of its energy below 100 Hz, so the biggest kills may be the quietest on iPad speakers. The player-hit cue is about level with one cannon report, not louder. Edward approved the explosions by ear; do not retune before he hears them on the iPad (**Q**).

**Unlock from the pad.** Audio unlocks only on pointer, touch and key events, and the sound button sits in the hidden deck. A polled pad press probably will not count as a gesture in Safari. A title screen with a tap, plus an in-playfield "tap for sound" line, is the dependable fix. iPad silent mode is not handled (no `audioSession` use).

**Originality note.** Several cues are adapted sound by sound from one named game's sound test (src/impact.ts:200; log.md:98-104). They are synthesized, but `main` already deploys to a public GitHub Pages address. See 4.9.

### 4.6 Game structure

The scene has five states: the scripted arrival, the valley fly-in, flying, paused and cleared (src/main.ts:500-501, 516-518). There is also a demo flight with lessons, opened by the Watch demo link, which reloads the page when it ends (index.html:70; src/main.ts:871-872; boss-handler.ts:282-284). That is half of an attract loop, and the shell design has to decide what becomes of it. Missing: title and start gate, stage card, fail state, game over, continue, bonus tally, options, ending. "Fly again" is a link to `./` that reloads the page and drops the practice parameters (index.html:74). The roadmap has no entry for any of this.

The piece everything else needs is a run state that outlives a scene: score, lives, loadout, stage index. Today those are scene fields zeroed in `create()` (src/main.ts:448-474). `scene.restart()` would also log a texture-key error per trace (src/beam.ts:7-20).

*Recommendation:* a pure RunState module first, then scenes for Boot, Title, Stage, Tally and Game Over, drawn in the playfield with the vector font. The font has only A-Z, 0-9, + and - (src/vector-font.ts:10-99), so glyph work comes first, and the localisation mechanism question arrives with it. Keep URL starts so playtest links still work. **Q:** whether a link with `encounter` or `loadout` skips the title; whether shell text waits for a localisation mechanism, since the project builds as if a second language ships soon; and whether a title that replaces "boots into flight" is wanted yet.

**Q items.** Practice and tuned flights can set the high score (src/high-score.ts:31). A blanket "practice" flag would exclude nearly every flight Edward plays, since his playtest links carry `loadout=max`; a per-mode record may fit better. Moving the pause and debrief panels into the canvas removes page text that the WCAG target names. Gating Tune behind a service mode touches the 2026-12-19 service-row decision; on the iPad with the Lite 2 the deck is hidden anyway, so this can wait.

**Not gaps against these consoles.** A single persistent high score already meets the cartridge baseline. A full attract loop and a timed score-attack mode are later proposals.

### 4.7 Controls and feel

**Variable step sizes (major).** The scene already sub-steps: `update()` cuts each frame's time into slices of at most 50 ms, at most three a frame, and carries the remainder forward (src/rules.ts:19-20, 78-87; src/main.ts:533-547). So the scene does not drop time itself. But the slices vary in length with the frame rate, and Phaser smooths and clamps the delta before the scene sees it (no fps config is set in the game config at src/main.ts:1731-1739). Per-frame travel is therefore uneven in the 35 to 47 fps passes. The seeded traces step at exactly 1/60 s by calling `advance` directly (tools/trace/trace.mjs:21, 112), so the live game never runs the arithmetic the traces check. A fixed 1/60 step would make the live game match the traces, with no re-record. One caution: `advance()` also redraws some Graphics, so more steps per frame cost more drawing; move those draws out first. **Q:** this touches "frame rate left alone" and needs an iPad feel check.

**The keyboard map is not agreed.** Issue #49 is still open (roadmap.md:118). Every new action, the shell and the pause menu need keys as well as pad buttons.

**The pad cannot finish a session.** After the boss no pad button works (src/main.ts:501). Nothing pauses on controller loss or focus loss. Button indices are literals with no tests. Six formations cycle one way on one button.

**Scripted loss of control (Q).** About 11 s per run (arrival plus fly-in). Skipping on replays is Edward's call.

### 4.8 Technology

- **The stage is hard-wired.** Route facts sit in at least seven modules (src/main.ts:21; src/city.ts:210-304; src/scenery.ts:40; src/valley.ts:52; src/handlers/stalker-handler.ts:69; src/rules.ts:72). There is no "current stage" value.
- **Enemies are not data.** They are singletons on repeating clocks (src/encounters.ts:98-125; raider-handler.ts:51-62), so a kill never buys quiet: the *simulated* run killed 51 raiders. Adding a kind touches about nine places in main.ts plus eight other files. Two seeds of a spawn list exist (encounters.ts:10-23, 144-151).
- **Effects start in play.** Effect buffers are synthesized on first use (impact.ts:347-382), pause leaves audio running (main.ts:1375-1383), and WebGL context loss is not handled.
- **Rendering is immediate-mode.** One reviewer counted 35,000 to 39,000 Graphics command entries rebuilt per frame in the dense districts and about 126 objects created per second (headless, not reproduced by the checker). No iPad profile links this to the logged dips, and the log's own guesses are open. Treat it as a strong hypothesis.
- **No browser check in CI.** The 1,742-line scene has no test, and main deploys automatically. The trace tool needs a globally installed Playwright and rewrites source by string match (trace.mjs:12-13, 86-93).
- **Saved keys** use two prefixes and one version suffix (`surrender.highScore.v1`, `shmup.tuning`, `shmup.muted`).
- **Two workflows publish to the same Pages site**, one without checks and with a dead trigger chain (.github/workflows/playtest.yml:3-8; preview-branch.yml:2-4).

### 4.9 Originality

Surrender has to stand beside the classics as its own game. Two places follow one studied game closely, and the repository's own notes say so.

- **The drone formations.** docs/musha-aleste.md:23 lists that game's formations as Forward, 3-Way, Back, Reverse, Roll and Free. Surrender's are Ahead, Defensive, Roll, Spread, Trailing and Free (src/formation-hud.ts:5), cycled on one button, with chip carriers, spare drones in reserve and three power tracks (docs/power-ups.md; log.md:25-27, 275). Two names are the same and the scheme is the same shape. Surrender's own additions are the Defensive guard, per-drone health and the missile radar.
- **The sound cues.** Several are adapted one by one from that game's sound test (src/impact.ts:200; log.md:98-104).

Mechanics of a genre are free to use, and a formation wing is a genre idea. But this much overlap with one game is worth reducing before Surrender is shown as a finished original. *Proposal:* rename Roll and Free, lean the design towards what is Surrender's own (the guard, drone health, the radar, Warden fear), and retune any cue that is recognisably its reference. Note that decision 1(b), power as health, would move the game closer to the same reference. **Q:** how far to move is Edward's call.

## 5. Defects and risks found along the way

| # | Item | Evidence | Size |
|---|---|---|---|
| 1 | Tapping the cannon beats 8 volleys/s: the cooldown is zeroed on release. Breaks an approved rate and every damage figure. | src/main.ts:878-882 | S |
| 2 | Camera shake grows with the square of the render scale: about ±46 x 61 logical px at x4 for a tower collapse, HUD included. Seen at x3 (*simulated*); x4 is calculated. | src/main.ts:133-134, 323, 1519-1520; Phaser Shake.js:244 | S |
| 3 | The scene freezes on the boss's death: `clearField()` sets `cleared` and `update()` returns. No pause is possible for the next 5.2 s. | boss-handler.ts:271-286; src/main.ts:501, 1538-1544 | M |
| 4 | Pad and keyboard cannot leave the clear screen; "Fly again" drops `encounter` and `loadout`. | src/main.ts:501; index.html:74 | S |
| 5 | Boss fan with an even count never hits a still fighter; boss is damageable during entry. Both are tuned values, so the fix is a **Q**. | super-warden.ts:107-114; boss-handler.ts:234-241 | S |
| 6 | Patrol Warden has no exit; the Switchyard curtain still fires as it arrives. | patrol-warden.ts:84-103; main.ts:639-655 | S |
| 7 | A stale comment says the cannon chip shows "C". The chip correctly draws the approved "P". Fix the comment, not the letter. | src/pickup-chip.ts:2, 37-43; gameplay-specification.md:13 | S |
| 8 | HUD weapon colours follow dead chip textures, not the chip drawn (cyan means drones on the chip, missiles on the HUD). | arcade-display.ts:36-39; pickup-chip.ts:15-19 | S |
| 9 | Boss meter sits inside the HUD band; curtain chevrons are drawn there too. Moving them is a **Q**: positions are meant to stay stable. | boss-handler.ts:31; route-handler.ts:16, 42-47 | S |
| 10 | Fly-in prompts and "Controller detected" go to the hidden deck. | src/main.ts:517-528; restoration.ts:8-10 | S |
| 11 | A second chip drop overwrites the falling chip and loses it from the cycle. | src/main.ts:1523-1533 | S |
| 12 | Enemy shots are unswept point tests tied to step size. Safe at 16 px; unsafe if the radius shrinks. | enemy-shot.ts:28-29; rules.ts:17 | S |
| 13 | Doc drift: frigate 14 HP in the spec, 16 in code; the roadmap says the patrol Warden has 10 HP, the code 100; README names the SN30 Pro; timeline shows eligibility, not launches. | gameplay-specification.md:36; roadmap.md:47; patrol-warden.ts:9; README.md:9, 25; timeline.ts:44-54 | S |

One reported defect was refuted and dropped: scene timers running through a pause. Pause is blocked whenever those timers exist.

## 6. A sequenced plan

Sizes are relative (S, M, L, XL). This plan extends the roadmap; it does not override the rule that a later phase must not start to avoid an earlier phase's exit check. Roadmap phases 2 and 3 (the iPad playtest and 0.1.0) come first as M0, and where 0.1.0 sits is question 3. Roadmap phase 4's two scene checks (the patrol Warden stat and reserve banking) move into M1, where the pickup and fighter-state modules make them unit tests.

| Milestone | Scope | Why here | Size | Exit check |
|---|---|---|---|---|
| **M0. Baseline.** Roadmap phases 2 and 3. | A recorded iPad session for the unplayed December changes, with an iPad-speaker listening test. The fixes that change no approved value: defects 1, 2, 4, 7, 8, 10, 11 and 13. A trace summary mode (per district: peak shots, hits taken, time to kill at loadouts 1, 2 and 4), which is the unchecked combat-lab list. | Every later tuning decision needs these numbers, and the tap bug corrupts them. | M | The summary prints for five districts and the boss. Edward has played the December build and the log names the commit. |
| **M1. Groundwork.** Roadmap phases 4 and 6. | One fighter-hit entry point (three today: main.ts:888-899, 1563-1567, 1688-1693); split hit-radius constants; swept enemy shots (defect 12); pure fighter state and RunState, designed with difficulty levels, continues and a second loop in mind; pickups module; pad and keyboard action map with tests; one save module. The fixed 1/60 step only if question 4 says so. Audio buses and a loop path can wait for M4. | Each is behaviour-preserving, and each is something the damage model or shell would otherwise build inline. | L | All 15 traces identical. The step change, if taken, has its own unit test of the accumulator, because the traces bypass `update()`, plus a frame-meter reading on the iPad in Neon Port before and after. |
| **M2. Survival and core loop.** New. | The chosen damage model, hull contact, hit and death feedback, a minimal game over on the existing panel with a restart, the drone role and reserve cap, the panic and speed decisions, bonuses and extends, and a checked plan for one-finger touch. Defects 3 and 5. Durability, boss and score re-tuning wait for M4, so they are done once. | No wave, boss or pacing number can be judged until hits cost something. | L | A run can be lost and restarted from the pad. Edward plays it on the iPad and says whether a hit now matters. |
| **M3. Shell and session flow.** New. | Font glyphs; Boot, Title with a start gate (which also unlocks audio), stage card, tally, Game Over, pause menu from the pad, restart without a reload, and a decision on the demo flight. Defects 6 and 9 if Edward agrees. | Needs RunState and a fail state; needs no new gameplay. | M | With only the Lite 2: title, play, lose or clear, tally, title, play again. Playtest links still open the encounter they name. |
| **M4. Vertical slice: one finished stage.** Absorbs #57, #58 and roadmap phases 5 and 7. | Before anything else: iPad frame numbers and a written budget, such as a minimum frame rate in the densest pass on the frame meter. Then a stage definition and spawn list, with Glass Meridian converted first (traces identical) and the timeline, level-timing and Tune tools kept working on the new format. Then, as separate pieces: re-authored waves, breathers and border beats; a multi-part boss with ceremony, tuned once to 60 to 90 s; own hulls for shared silhouettes; palette roles; effect coverage; audio buses; four music pieces. If the music slips, the slice ships its other pieces and says so. | Proves every system and the content pipeline once, at the quality bar, before multiplying. | XL, in about six PRs | Each piece has its own check. Overall: one stage with music that holds the written frame number on the iPad, and the trace summary shows hits per district rising towards the boss. |
| **M5. Second stage.** Roadmap phase 9. | A new route from data and new art: its own theme, boss, mid-boss, three to five enemies and track. Needs the stage concepts from question 7 first. | Tests the format before more stages depend on it. | L | No stage name appears in FlightScene; stage 1 traces unchanged; Edward has played both stages in one run. |
| **M6. Content scale-up.** | One stage at a time, each with its boss, enemies and track, and each with the M5 exit check. Then difficulty levels, the ending and credits. Then optional score attack, attract loop and the marketing site. Roadmap phase 8 (touch) fits wherever a session shows the need. | Content is cheap only once the format is proven. | XL | A full run from title to credits on the iPad. |

A browser smoke test in CI was considered for M0. It needs Playwright as a project dependency, which the trace tool deliberately avoids (tools/trace/trace.mjs:12-13), and it changes CI. It is worth doing, but as its own reviewed change, and it is a question for Edward.

## 7. Decisions for Edward

**Answered by Edward on 2026-12-25.** The options below are kept as they were asked.

| # | Decision | Edward's answer |
|---|---|---|
| 1 | Damage model | (a) Three lives. One hit costs a life, with an instant respawn, about 2.5 s of invulnerability and partial power loss. |
| 2 | What drones are | (b) Armour in every formation, shown as pips on the HUD. This was not the recommended option. Drones are now a second health pool beside the lives, so enemy fire has to be tuned with that in mind. Still open: whether reserves stay uncapped. |
| 3 | Where 0.1.0 sits | (a) At the end of M0, as the prototype milestone. |
| 4 | Fixed 1/60 step | (a) Adopt it in M1, after an iPad feel check. |
| 5 | Glass Meridian's shape | Split at the valley into two stages. Edward first asked how long a stage should be. The answer given: four to five minutes with the boss, and the first stage shorter. With that target the recommendation changed from (a) to (b). The first of the two stages needs its own boss. |
| 6 | Music | (a) Synthesized tracker songs rendered to looping buffers, starting with four pieces. |
| 7 | Target size | (a) Six stages of about four minutes, with a one-line concept for each written before M5. |
| 8 | Fairness controls | (a) A hit-radius slider and a speed control trial in M1, chosen in M2. |

What the answers change in the plan of section 6:

- **M4 and M5.** The stage split means M4's "one finished stage" is the first half of Glass Meridian with a new boss, and the valley half with the Super Warden is the natural second stage for M5. Two of the six stages then come from scenery that exists.
- **M2.** The drone wing is designed as armour: pips on the HUD, and enemy fire tuned against lives plus drones.
- **M1.** The fixed step is in scope, with its own unit test and iPad frame-meter check.

1. **Damage model.** (a) *Recommended:* three lives, one hit costs a life, instant respawn with about 2.5 s of invulnerability and partial power loss. (b) Power as health: a hit removes a weapon level or a drone; a life is lost only at base loadout. (c) Checkpoint restarts. (d) Keep hits free for now.
2. **What drones are.** (a) *Recommended:* weapons; only Defensive trades drone health for protection, and reserves, uncapped until now, are capped at about five. (b) Armour in every formation, shown as pips on the HUD. (c) Leave as is until the damage model has been played.
3. **Where 0.1.0 sits.** (a) *Recommended:* authorise 0.1.0 at the end of M0 as the prototype milestone, so groundwork and stage data are not blocked. (b) 0.1.0 is the vertical slice (end of M4). (c) Keep the current rule and defer all stage-format work.
4. **Fixed 1/60 simulation step.** (a) *Recommended:* adopt it in M1 after an iPad feel check. (b) Try it behind a switch first. (c) Leave timing alone.
5. **Glass Meridian's shape.** (a) *Recommended:* keep one route, re-authored as events with breathers, and decide length after playing it. (b) Split at the valley into two shorter stages. (c) Keep the pass table and only retime it.
6. **Music.** (a) *Recommended:* synthesized tracker songs rendered to looping buffers, starting with four pieces; you choose who composes after hearing a first draft. (b) A live tracker scheduled in real time. (c) Recorded audio files.
7. **Target size of the finished game.** (a) *Recommended:* six stages of about four minutes, with a one-line concept for each written before M5. (b) Seven or more. (c) Decide after the vertical slice.
8. **Fairness controls, tried on sliders before deciding.** (a) *Recommended:* a hit-radius slider and a speed control trial (three gears or hold-to-slow) in M1, chosen in M2. (b) Keep 16 px and one speed. (c) Shrink the radius only.

These eight are the decisions that shape the plan. Smaller questions raised in the text stay marked **Q** where they arise and can wait for their milestone: the panic resource, the high-score rule for practice flights, moving the pause and debrief panels into the playfield, the Tune service mode, boss and enemy durabilities, the boss fan and entrance, the fighter's fill and roll art, skipping scripted sequences, the fixed chip cycle, auto-fire on lock, explosion levels, shake and hit-stop, the boss meter position, the title and playtest links, shell text and localisation, a CI browser test, and how far to move from the studied game (4.9).

## 8. What this review did not check

- **Hardware.** Nothing was played on the iPad with the Lite 2. Feel, frame rate, latency, touch and Bluetooth behaviour are unverified, and most December changes have never been played on hardware.
- **Sound.** Nobody listened to anything. Levels and spectra were computed from the code. Whether Safari accepts a pad press as an audio gesture, and silent-mode behaviour, are unknown.
- **Frame cost.** The Graphics and allocation counts are one reviewer's headless figures and were not reproduced. The cause of the iPad dips and the long opening frames is open.
- **Simulated play.** The playthrough ran at 5 to 11 fps with a bot that ignored chips for 142 s, so its drone and reserve observations do not describe a real player. Measurements used a scratch copy and a scripted fighter.
- **Appearance.** One pass judged the districts alike from code; the playthrough's screenshots showed them distinct. The muzzle-flash and bullet-contrast concerns need a 60 fps capture.
- **Accessibility.** Sizes and contrast were read from CSS, not measured. No screen reader was used.
- **The benchmark.** Era stage counts, durations and thresholds are from memory.
- **This document.** The lead reviewer merged and corrected the findings but did not re-run the checks.

### Areas this review never examined

- **Stage themes.** No concepts for the other stages, or for what the name Surrender means in play. M5 and M6 cannot be sized without them.
- **Art production.** Hulls are drawn in code (src/hull-art.ts). Going from about 5 hull shapes to 20 or more kinds, multi-part bosses and six stage looks is probably the largest content cost. Music was sized; art was not.
- **Touch play.** One-finger play is a supported mode. Lives, a panic button, speed gears, the title and the pause menu were not designed for it.
- **The playfield shape.** The 360 × 480 portrait field (src/resolution.ts:4-5) was not compared with the consoles' landscape screens, a wider panning field, or a split between ground and air targets.
- **Difficulty and replay structure.** Difficulty select, rank, a second loop and continue limits were only named.
- **The authoring tools.** The workshop, enemy-behaviour, level-timing and weapons tools, the timeline and the Tune panel are the content pipeline today. The plan says to keep them working but not how.

