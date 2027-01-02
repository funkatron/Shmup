# Agent log

Record meaningful changes, the reason for each decision, what was verified, and what still needs a playtest. Dates below use the project owner's local date. Each build displays its own UTC timestamp.

**Edward's decisions, playtest answers and flight results go here**, in his own words where they are short, not in an agent's private memory. An agent's memory holds only where to look. Read this paragraph and the last three entries before starting work. *(Edward, 2026-12-27)*

## 2026-11-19 · Flight and vector display · PR #1

| Build | Decision and evidence |
|---|---|
| `c7aca8a` → `860c286` | Established a 360 × 480 playfield. Edward loaded the build on iPad through Termius and confirmed the Lite 2 was detected. The first 180 px/s D-pad pass felt a little slow. |
| `77fa5ff` → `053221b` | Raised speed to 210 px/s. Added version, commit, build time, and speed above the playfield so feedback can identify the running build. |
| `c80da60` | Added scrolling ground marks and held forward fire. Two horizontal sweeps in Edward’s reference clip gave an estimated 185–190 px/s when scaled to our playfield. Edward liked 210 px/s with the visual cues present. Keep that setting as the playtest baseline. [M.U.S.H.A. movement reference at 9:00](https://youtu.be/mYg2Bt4L1go?t=540) |
| `9813309` | Added one repeatable crossing target. Simulated checks covered hits, misses, and respawn. Edward reported the iPad test worked well. |
| `d80388a` | Added wireframe canyon walls, traced ships, a tight glow, and a magenta shot aimed once per pass. The TypeScript check and production build passed. An offscreen render and simulated inputs covered the visual composition, fixed aim, repeat firing, and player-hit feedback. |
| Documentation | Added setup and controls for players, contributor guidance, and this log. [PR #1](https://github.com/funkatron/Shmup/pull/1) |

**Visual feedback.** Edward’s first impression of the current presentation was “This looks pretty good.” Keep the vector treatment as the visual baseline.

**iPad visibility check.** Edward confirmed he could see both the crossing target and its incoming magenta projectile against the canyon. The ship’s bright core during a diagonal turn remains an open playtest question.

### Vector-display references

- **Atari, Star Wars Operator’s Manual (TM-225).** The self-test section’s grid pattern (Figure 2-9) and intensity test give concrete examples of colored straight lines, convergence, and intensity on the arcade display. They informed our palette and black field. [Operator’s manual](https://www.vernimark.com/arcades/wp-content/uploads/2018/04/starwars_tm225.pdf)
- **Wells-Gardner 6100 Vector Monitor FAQ and Guide.** The discussion of X/Y deflection and Z-amplifier intensity explains how a beam traces lit segments and blanks between them. We use separate paths for disconnected lines and vary brightness between scenery and gameplay. The halo width and falloff are our visual approximation for an LCD. [Technical guide](https://www.coinopstuff.com/manuals/wells-gardner-6100-faq-and-guide.pdf)

## 2026-11-19 · Musha Aleste reference study · PR #1

Examined the supplied recording in timed frames, identified the Stage 1 source from the playback overlay, and checked the flight, weapons and formation rules against the manuals. The two sweep estimates above belong to the uploaded Stage 1 passage. The 9:00 link points to a separate video. The study links both recordings, both manuals, the mechanics reference and the Compile team interview. The next playtest proposed is a single dim crossing landmark at the established 210 px/s. [Research and measurement notes](../docs/musha-aleste.md)

## 2026-11-19 · Canyon bridge playtest · PR #1

Added a segmented blue bridge to one scrolling canyon strip. It follows the floor at 70 px/s and returns every 640 logical pixels (about 9.1 seconds). The rails break across the center to leave dark space around the pilot. The default preview includes the bridge. Append `?bridge=off` for the comparison. [Stage 1 movement study and sources](../docs/musha-aleste.md)

- [x] TypeScript check and production build passed.
- [x] Simulated 20 seconds at 60 Hz in both modes. Verified the bridge follows its strip, wraps twice offscreen, and yields identical actor and projectile states with held fire.
- [ ] Check perceived speed and magenta-shot visibility on iPad Safari with the Lite 2. Local Chromium could not launch in this environment, so the rendered comparison is pending.

## 2026-11-20 · Lite 2 controls · PR #1

Start (+) toggles pause on a fresh press. The scene keeps polling the pad while gameplay and burst tweens are paused. The left stick uses eight equal direction sectors and a 30% radial dead zone. The D-pad has priority when it supplies a direction. Both use the established 210 px/s movement.

- [x] TypeScript and Pages production build passed. Simulated all eight stick directions, neutral drift, held Start, frozen scene state and resume.
- [ ] Confirm Start and left-stick mapping on the physical Lite 2 in iPad Safari.

Edward reported “Working great” after the Lite 2 controls update. Use this flight tuning as the baseline for encounter design.

## 2026-11-20 · Automatic Pages previews

Pushes to controller-flight signal the build on main, which is authorized by the existing Pages environment rule. The README links the public preview. GitHub Actions builds the current branch head and prints its commit in the game.

## 2026-11-20 · Carrier pickup encounter · PR #1

Added the green cargo carrier proposed after the flight test. It crosses right to left below the raider every ten seconds. A bolt releases a hollow chip that drifts down and sideways. Catching it produces a gold flash. [Movement and pickup reference](../docs/musha-aleste.md)

- [x] TypeScript check and Pages build passed. Simulated held fire, chip drop, drift, pickup flash and next carrier pass.
- [ ] Confirm the carrier and chip are distinguishable during a sweep on the iPad.

**iPad playtest feedback on `bfb7a6c`.** Edward interpreted the chip as a power-up and aggressively pursued it. The expected reward gave him a reason to leave his firing lane. Edward could track the magenta shot and take evasive action during pursuit. He enjoys the chaos of a target-rich screen, and can lose track when it gets busy. For a first density test, try a short flight of shootable targets during the chip chase with the same raider firing pattern. Check whether he can still see a way out.

## 2026-11-20 · Parallax and scout formation · PR #1

Edward asked for geometric op-art and enjoys pursuing a pickup through a busy screen. Six dim violet traces on each bank change spacing at each fold. They scroll at 24 px/s behind the 70 px/s canyon. The asymmetry and open center give the player a place to reacquire the cyan ship. The five orange scouts follow one shallow arc, staggered by 0.38 seconds. Only the raider fires. See the [vector display references](#2026-11-19--flight-and-vector-display--pr-1) and [flight study](../docs/musha-aleste.md).

- [x] TypeScript and Pages production build passed. Simulated tile coverage across wraps, scroll rates, pause/resume, matching encounter timing with parallax disabled, three scout formations, hit persistence, respawn, and raider fire count.
- [ ] On iPad with the Lite 2, pursue the chip during the wave and check whether the magenta diamond stays readable where the two banks overlap.

## 2026-11-20 · Opposing scout flight · PR #1

Edward found the parallax and five-scout pass more exciting and asked for higher intensity. Four additional scouts enter from the right 2.55 seconds into the carrier cycle. They move at 148 px/s on a lower arc, facing their direction of travel. The first flight moves at 102 px/s. Both clear around 6.2 seconds, leaving time to collect the chip and follow the raider's shot. [Previous playtest and design references](#2026-11-20--parallax-and-scout-formation--pr-1)

- [x] TypeScript and Pages production build passed. Simulated overlapping flights, the gap before the next pass, hits on returning scouts, reset, pause and enemy shot count. PR review and inline-comment lists were empty.
- [ ] Check on iPad whether switching firing lanes to catch the faster scouts still leaves time to spot the incoming diamond.

## 2026-11-20 · Mirrored encounters, deeper terrain and impact feedback · PR #1

Edward found the incoming diamond harder to track on build 194d24b and enjoyed that tension. Alternate ten-second encounters reflect all enemy paths. A slow floor (18 px/s), mid-distance walls (70), and projecting shelves (148) strengthen the sense of height along the edges.

The supplied 15.87-second Stage 1 recording contains stereo audio. In its 8–12 s passage, the 60–240 Hz band peaks roughly 9 dB above its median near 9.1 s (mono mix, Hann-windowed FFT). Music, fire and impacts overlap. This is a mixed-track measurement. The synth settings are original tuning choices. [Clip timing and source](../docs/musha-aleste.md) · [VICIOGAME gameplay index](https://viciogameblog.com/2022/06/24/genesis_musha_aleste_complete_gameplay/)

A falling pitch and noisy attack feed a 5-bit, 8 kHz sample-and-hold mixed with an uncrushed body. Hull size determines pitch, decay and fragment count. Paired red-orange and blue broken line traces separate briefly around the wreck, behind gameplay actors. The chip and player hit retain their distinct existing feedback.

- [x] TypeScript and Pages production build passed. Simulated original, mirrored and returning passes, hull-specific effects, both color traces, tween cleanup, finite audio buffers with quiet endings, and mute.
- [ ] Check sound unlock and bass audibility on iPad speakers. Follow the green chip through a carrier breakup to assess the local color split.

## 2026-11-20 · Explosion timbre · PR #1

Edward liked the low thud on e898ab7 and described the attack as a balloon pop. Shortened the pitch sweep, gave the crushed noise its own low-mid rumble, and added a quieter second knock that scales with hull size. The carrier now lasts 390 ms with its second attack about 94 ms in. [Original impact reference](../docs/musha-aleste.md)

- [x] TypeScript and Pages build passed. Generated all three hull buffers at 44.1 and 48 kHz and checked sample peaks, finite output, and quiet endings.
- [ ] Listen on iPad for hull breakup during a carrier kill and for distinct scout hits during sustained fire.

## 2026-11-20 · Explosion reverb · PR #1

Edward liked the carrier's low thud and wanted a longer explosive decay across the three hulls. Re-examined the mixed audio from the [Stage 1 reference clip](../docs/musha-aleste.md). Music and effects overlap, so the decay settings are playtest choices. Four damped feedback paths build a diffuse return after the initial 30 ms. Scout, raider and carrier decay settings are 0.48, 0.78 and 1.25 seconds.

- [x] TypeScript and Pages build passed. Rendered all hulls at 44.1 and 48 kHz, verified the original attack, signal after the dry hit, taper to silence and peak headroom in each individual sample. Rendered a matched carrier A/B with the same noise seed and gain.
- [ ] Listen for the tail on iPad, especially when multiple scouts break apart.

## 2026-11-21 · Ship breakup references · PR #1

Edward tentatively identified 011–013 in his numbered M.U.S.H.A. sound-test capture as ship explosions. The first isolated plays begin at 0:34.87 (011), 0:36.80 (012), and 0:38.20 (013). Their measured active spans are about 0.87, 0.18 and 0.88 seconds. The scout draws on 012's short bright strike, the raider on 011's uneven surges, and the carrier on 013's bass body. The declining high-frequency content of 029 at 1:45.31 informed the darkening noise return. The reference informed synthesis only. Each ship uses fresh synthesized noise on first use and the same cached buffer for subsequent hits.

- [x] Built the Pages bundle, type-checked, and rendered all hulls at 44.1 and 48 kHz. Checked individual peaks and quiet endings. The audition uses game gain and includes space for the tails.
- [ ] Check closely spaced scout kills and the carrier tail on iPad speakers.

## 2026-11-21 · Low-mid explosion body · PR #1

Edward wanted more low-mid weight in the previous audition. Applied a broad 300 Hz bell before the reverb and output saturation. The scout gets 3 dB of EQ gain, the raider 6 dB and the carrier 8 dB. At matched full-buffer RMS, a fixed-seed render gained 2.2, 3.7 and 4.3 dB respectively in the 200–400 Hz band.

- [x] TypeScript and Pages build passed. Checked individual buffers at 44.1 and 48 kHz for finite samples and headroom. Rendered same-seed old/new pairs at matched RMS.
- [ ] Audition overlapping explosions on iPad speakers.

## 2026-11-21 · Scout breakup and diffuse tails · PR #1

Edward heard a typewriter in the scout and metallic ringing in the reverb. The scout now has three overlapping noise bursts, a lower body and slight per-hit speed variation. Replaced the four recirculating delays across all hulls with a diffuse filtered-noise tail driven by the dry signal’s energy. The 300 Hz hull EQ remains in place.

- [x] TypeScript and Pages build passed. Rendered old/new scouts, five successive kills, and isolated larger hulls through the playback path at 44.1 and 48 kHz. The overlapping audition stayed below full scale.
- [ ] Check the new scout in a wave and the carrier decay on iPad speakers.

## 2026-11-21 · Octave and delay audition · PR #1

Added opt-in half-speed and quarter-speed playback of the existing hull sounds. An optional low-passed echo taps the impact at 145 and 325 ms, at 24% and 10% gain. Delays are scaled in the cached buffer so octave changes preserve echo timing. The scout retains its small per-hit speed variation.

- [x] TypeScript and Pages build passed. Rendered all three ships at both pitches through the playback path with matched noise seeds for the echo comparison. Checked finite, unclipped audition output.
- [ ] Compare scout overlap and carrier weight on iPad speakers.

## 2026-11-22 · Combat audio and power-up study · PR #1

Promoted the octave audition to the normal game mix. Scouts and raiders use half speed and carriers quarter speed, with the two damped repeats. Added a 65 ms descending player bolt and a 210 ms rising raider projectile cue, triggered at launch and cached under the existing sound toggle.

- [x] Production Pages build and TypeScript check passed. Exercised both launch sounds and three explosion buffers at 44.1 and 48 kHz, checked individual samples for headroom, and verified mute gating and bolt buffer reuse.
- [ ] Audition sustained fire over the carrier tail on physical iPad speakers. Check whether the incoming cue remains recognizable with eyes on the ship.

The [power-up study](../docs/power-ups.md) links the original Musha Aleste and Blazing Lazers manuals and proposes a first-chip reward for the existing carrier.

## 2026-11-22 · First carrier chip equips a wing pod · PR #1

Implemented the [first-chip experiment](../docs/power-ups.md). The hollow cyan pod adds a parallel bolt to the right of the fighter. Both bolts use the existing enemy collision logic. Repeat pickups preserve the single pod for the flight.

- [x] TypeScript and production build passed. Simulated single fire, chip collection, a two-bolt volley, a carrier kill by the offset bolt alone, repeat collection and one sound per volley.
- [ ] On iPad with Lite 2, hold fire through the pickup and judge whether the second lane is easy to use during a scout crossing.

## 2026-11-22 · Twin pods and spread fire · PR #1

Extended the [carrier-chip progression](../docs/power-ups.md). Chip two equips the left pod. Chip three tips both outer lanes outward by 12 degrees. All levels retain the center shot, firing cadence and one cue per volley.

- [x] TypeScript and Pages build passed. Simulated all four formations, a fourth pickup at the cap, firing cue counts and a carrier hit from the angled left lane.
- [ ] Try the third pickup during the mirrored scout pass on iPad with the Lite 2. Check whether targets remain easy to track between the outer lanes.

## 2026-11-23 · Fourth-chip homing missiles · PR #1

Edward wanted a bloom that opens at 45° and narrows toward a target. Chip four adds a pair to the three-bolt spread, initially coasting outward before steering toward the nearest enemy ahead. A short mint tracer follows each actual path. Missiles run on a separate cooldown to give each pair room to read.

- [x] TypeScript and Pages build passed. Simulated all four chip pickups, the five-projectile launch, opposing launch angles, outward travel and missile cleanup.
- [ ] Check tracer shape and incoming-shot visibility during a busy scout wave on iPad.

## 2026-11-23 · Lower-city parallax · PR #1

Added four horizontally wrapping vector strips below the flight path. The skyline, signs, elevated rail and roof aerials move at 6, 17, 34 and 60 logical pixels per second against the vertically scrolling canyon. Their scene clock freezes on pause. Test the lower edge during a carrier chase on iPad.

- [x] TypeScript and production build.
- [ ] Physical Lite 2 and iPad readability check.

## 2026-11-23 · City overflight · PR #1

Replaced the side-on skyline with a projected street grid beneath the entire route. A moving nine-row window generates consistent buildings from block and lot coordinates. Roof heights produce different projected speeds, and the avenue bends between blocks. The original scrolling canyon banks sit above the district.

- [x] TypeScript and production Pages build passed.
- [ ] Physical iPad readability and frame pacing during a full missile volley.

## 2026-11-23 · Warden boss · PR #1

A 48-hit vector gunship takes over the city after four carrier passes. Its charge traces show the incoming fan directions. Half hull adds two outer rounds and shortens the interval. Destruction clears incoming shots and restores the carrier encounter. The README links a direct boss playtest.

- [x] TypeScript, production build and simulated scene combat. Verified entry, three-shot attack, half-health transition, expanded fan, defeat and wave resumption.
- [ ] Test attack readability and sustained aim on iPad with Lite 2.

## 2026-11-23 · Encounter audio · PR #1

Reviewed the [numbered sound-test catalog](https://chatgpt.com/library?file_id=libfile_bcb5557bfdf08191aa362ef727825738&account_id=personal) from Edward’s recording. These are original synthesized cues. The mappings describe our game design, rather than confirmed uses in M.U.S.H.A.

| Event | Reference and adaptation |
|---|---|
| Collect chip | 022 stepped rise. Four short ascending pitches cut through firing. |
| Launch two missiles | 004 falling whistle. One descending, gritty sweep per pair. |
| Warden locks aim | 006 rising rush. Compress the climb to 610 ms inside the 650 ms warning. |
| Incoming projectile hits fighter | 019 stubby low strike. One crunchy pulse per collision frame. |

- [ ] Check warning audibility during held fire and pickup clarity on physical iPad speakers.
- [x] TypeScript, production build, simulated Warden fight, and 48 kHz buffer checks for signal, peak level, reuse and mute.

## 2026-11-23 · Flight feedback · PR #1

Sound defaults on and remembers an explicit mute. A playfield tap retries suspended audio on browsers that gate playback. Start opens a fixed pause overlay with projectile accuracy, total kills, Wardens, chips and incoming hits. A pickup grows 25% and brightens over half of its 900 ms cycle. Its collision radius remains 13 logical pixels.

- [x] TypeScript, production build and simulated audio/flight checks covered mute preference, gesture retry, two-projectile accuracy, pickup, kill, hit and pause/resume.
- [ ] Check initial audio activation and pickup visibility on physical iPad with Lite 2.

## 2026-11-23 · Earlier spread and growing missile volleys · PR #1

Edward wanted chip two to unlock spread and every pickup after missile unlock to matter. Chip three equips the first missile pair. Each subsequent chip adds a left and right missile inside the 45° fan.

- [x] Simulated pickups from zero through ten chips, checking spread angles, missile counts, unique launch lanes and projectile statistics. TypeScript and production build passed.
- [ ] Check tracer readability and frame pacing with several missile pairs on the physical iPad.

## 2026-11-24 · Independent missile locks · PR #1

Each missile selects from its own position at launch and when it loses its lock. Prioritize enemies with the fewest active locks, then distance. Keep valid locks through the turn.

- [x] TypeScript and production build. Simulated six launches across three scouts, an empty field and four launches against a lone Warden.
- [ ] Check split tracer paths during a scout crossing on iPad with the Lite 2.

A coral twin-tube frigate crosses each ten-second wave. Its pink missiles snapshot the fighter position at launch and use the straight enemy-projectile movement path. The frigate can be destroyed or acquired by friendly missiles.

- [x] TypeScript, production build and simulated twin launch with a subsequent fighter sidestep.
- [ ] Playtest the dodge during a carrier pass on iPad.

## 2026-11-24 · One-finger flight · PR #1

Edward had no controller available. Holding the canvas fires, and dragging from the touch origin steers with proportional speed up to the controller speed. Release stops both. A header button opens the existing pause and statistics view.

- [x] TypeScript, production build and simulated controller-free firing, half-speed steering, cancellation and pause/resume.
- [ ] Physical iPad Safari touch feel and audio unlock.

## 2026-11-24 · Crossing fire over the city · PR #1

Sampled frames across Edward’s 16-second [M.U.S.H.A. reference](https://youtu.be/mYg2Bt4L1go?t=540) and the official Steam trailers for [Ikaruga](https://store.steampowered.com/app/253750/), [DoDonPachi Resurrection](https://store.steampowered.com/app/464450/) and [Crimzon Clover](https://store.steampowered.com/app/1718160/). The clip shows the fighter sweeping beneath a bridge and incoming fire. Ikaruga’s opening formation, the repeated projectile lanes in DoDonPachi, and Crimzon Clover’s multi-target lock-on sequences informed our second pair of crossing flights.

The ten-second pass now sends 20 scouts in four formations. Leaders aim one three-way fan each and withhold fire inside 90 logical pixels. Late flights cross at different heights while the frigate is active. The Warden telegraphs five rounds, then seven below half hull (including the half-hull threshold). Its warning still lasts 650 ms.

- [x] TypeScript and production build. Simulated a full untouched pass, 20 scout entries, 16 hostile projectiles, the boss transition, both boss fans and one-finger steering/fire.
- [ ] Judge pickup readability and missile-heavy frame pacing on physical iPad.

## 2026-11-24 · Warden hull damage · PR #1

Doubled the hull from 48 to 96 HP. Each quarter lost replaces intact vector panels with persistent jagged traces, first on the left wing, then the right, then the core. The meter retains twelve segments and the seven-round attack begins at half hull.

- [x] TypeScript, production build and simulated 96 bolt hits, including all damage stages, defeat and a fresh hull on re-entry.
- [ ] Check damage readability during sustained fire on physical iPad.

## 2026-11-24 · Audible Warden damage · PR #1

Edward confirmed the hull damage is visible. Each change of hull texture now triggers a cached sound through the existing mute control. The wing crack is short and noisy, the second breach descends in steps, and the core rupture has the longest low-mid tail.

- [x] TypeScript, production build and simulated full fight. Sustained bolt hits triggered exactly three damage cues at 72, 48 and 24 HP.
- [ ] Audition the transitions over sustained fire on physical iPad speakers.

## 2026-11-24 · Cannon and accelerating missile volleys · PR #1

Player bolts use a short crushed-noise crack over a low impact. Missile launches use a half-second rising turbine and brightening exhaust, once per salvo. Missiles begin at 145 logical px/s, gain 440 px/s each second to a 480 px/s ceiling, coast outward for 0.28 s and keep 0.50 s of trail. Extra pairs open the fan by 7° per side up to 75°, then fill intermediate lanes.

- [x] TypeScript and production build, synthesized buffers and cache reuse, simulated three-pair launch angles, acceleration to cruise and trail history.
- [ ] Judge cannon/engine balance and bloom visibility on iPad during continuous fire.

## 2026-11-24 · Five-chip start and first-tap sound · PR #1

Edward requested the equipment from five chips and reported that sound required an off/on cycle. Both wing pods now start in firing position with three-way cannon fire and six homing missiles. The next pickup adds two more missiles. The flight counter records chips picked up during play.

The sound button shows **Enable sound** while the audio context is suspended. Tapping the playfield or that button retries playback and starts a silent sample during the gesture. A saved mute still takes effect on reload. [MDN Web Audio autoplay guidance](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay#autoplay_using_the_web_audio_api)

- [x] TypeScript and production build passed. Simulated the first volley and a real pickup through the flight update loop. Confirmed three bolts, six then eight missiles, and zero then one chip collected.
- [x] Simulated suspended audio on startup, unlock by touch or sound button, cannon playback, saved mute, and listener cleanup.
- [ ] Confirm audible first fire on iPad Safari and the Lite 2 after a fresh load. Local Chromium could not launch because its process socket was unavailable.

## 2026-11-24 · Missile locks and impacts · PR #1

Edward confirmed the previous preview worked well. Each tracked enemy now gets four colored vector corners. Missiles sharing that target use its color for their hull and trail. Segment versus hit-box collision handles sideways flight and removes a missile and its trail in the impact update.

- [x] TypeScript and production build. Simulated two simultaneous target colors, shared missile tints, a horizontal hit, single damage registration, and removal of the projectile, trail and final lock.
- [ ] Judge reticle readability on iPad during a six-missile volley.

## 2026-11-24 · Three weapon buttons · PR #1

Fresh flights have one cannon bolt. Carrier drops rotate by destruction through green cannon, cyan missile and violet double. Independent inputs and cooldowns allow simultaneous fire. The Lite 2 mapping uses face-button positions in Mega Drive A/B/C order (left/bottom/right). Touch fires all equipped weapons.

The Gunhed / Blazing Lazers manual lists Homing Missile, Shield, Multi-Body and Full Fire. The C weapon adapts Multi-Body into a trailing ship with a dedicated trigger. [Official manual, Power Up Items](https://dds.konami.com/games/manual/pcemini/en_Blazing.pdf)

- [x] Production build and TypeScript. Simulated fresh loadout, independent pickups, individual and combined buttons, repeat upgrades, and one-finger firing.
- [ ] Confirm physical button positions in iPad Safari and judge the trailing ship during turns.

## 2026-11-24 · Four levels per weapon · PR #1

The cannon starts at L1 and gains a second parallel lane, a third parallel lane, then faster fire. Missiles and the double start unequipped. Missile levels launch two to eight rounds. Double levels shorten the firing interval from 320 to 140 ms. All three cap at L4 and the pause panel shows current levels. Excess pickups count in flight statistics.

- [x] TypeScript, production build and simulated independent buttons, all four tiers, excess pickups and fresh-flight reset.
- [ ] Playtest the L4 double cadence and controller mapping on iPad.

## 2026-11-24 · Burst cadence · PR #1

Holding B or the playfield fires four straight cannon volleys and skips the next two firing steps. Levels 1–3 use 120 ms steps and L4 uses 90 ms. Releasing the trigger resets the burst. Missiles and the double keep independent clocks.

- [x] TypeScript and production build. Simulated volleys at steps 0–3, 6–9 and 12 at all four levels, plus a fresh touch trigger after release.
- [ ] Judge burst rhythm on physical iPad.

## 2026-11-24 · Beam drone formations · PR #1

Each violet chip adds or replaces one drone up to four. The SN30 Pro right face button fires one short beam per surviving drone. X or the on-screen formation button cycles Ahead, Free, Defensive, Roll and Spread. Free pursues and aims while the player controls the trigger. Defensive widens the interception radius. Any drone struck by an enemy hull or projectile is lost.

- [x] TypeScript and production build. Simulated the pickup cap, replacements, X edge detection and wraparound, five formation behaviors, nearest beam impact, defensive interception, enemy contact and firing once per surviving drone.
- [ ] Check beam visibility in a crowded wave and test the controls on a physical SN30 Pro.

## 2026-11-24 · Four cannon lanes and reserve drones · PR #1

L4 adds a fourth straight bolt with the existing four-volley cadence. Drones fire automatically every 320 ms, absorb three distinct impacts, and change tint as they take damage. Sustained contact with a single enemy hull counts once. Once cannon and missiles reach L4 and four drones are active, any chip banks one spare. A loss immediately launches one full-health replacement. Pause shows reserves.

- [x] TypeScript and production build. Simulated four straight lanes, firing without input, three-hit destruction, continuous contact, all three excess chip types, reserve deployment and flight reset.
- [ ] Playtest the four-lane spacing and defensive formation on iPad.

## 2026-11-24 · Surrender flight arrival, score and demo · PR #1

Edward named the game Surrender. The opening projects a wireframe fighter through a changing camera yaw, elevation and scale before handing off to the flight sprite. Encounter time begins after arrival. A separate demo session steers and uses the real weapon logic while a face-button diagram highlights the current lesson. Player and demo scores are per flight. See the README for point values.

- [x] TypeScript, production build and scene simulation. Verified intro handoff, frozen encounter time during arrival, all four lessons and wraparound, demo firing and formation change, fresh score, and all enemy awards.
- [ ] Check the opening transition and demo readability on physical iPad.

## 2026-11-24 · Demonstrate a power-up pickup · PR #1

The demo opens with a marked carrier pass. Cannon fire destroys it, the guide ring shifts to its chip, and the autopilot flies through it. Collection advances the actual cannon level and the fighter shows the paired volley for two seconds before the control lessons.

- [x] Simulated the encounter at 10, 16.67, 33.33 and 50 ms per update. Verified all three captions, one chip pickup, cannon L2, a second firing lane and handoff to steering. TypeScript and production build passed.
- [ ] Check guide-ring readability on physical iPad.

## 2026-11-24 · Drone targeting and fighter scale · PR #1

The fighter renders at 130% scale with the same gameplay hit radius. Drone travel and Roll angular speed dropped by 25%. Each drone keeps a distinct visible target until it is lost. Violet rings show drone assignments. Defensive beams intercept hostile projectiles. Extra drones hold fire until a target becomes available.

- [x] TypeScript, production build, pickup-demo regression and simulated drone motion, stable distinct locks, ring count, defensive projectile selection and removal.
- [ ] Judge violet ring visibility alongside missile brackets on iPad.

## 2026-11-24 · On-screen flight controls · PR #1

Added a dedicated bottom row for an eight-way directional pad and separate B, Y and X controls. Captured touch pointers let the pilot steer and hold either or both weapons independently. The existing one-finger playfield gesture remains available.

- [x] TypeScript and production build. Simulated simultaneous steering, cannon and missiles, a direction change, independent cancellation, loss of pointer capture and formation selection. Drone locks and the pickup demo also passed their simulation checks.
- [ ] Check two-thumb reach on physical iPad.

## 2026-11-25 · Glass Meridian · PR #1

Designed ten carrier passes across four districts, with authored scout paths, changing architecture, two-lane gaps in missile curtains, and a three-second approach. The 192-HP Super Warden introduces twin emitter fans, alternating curtains and a faster core phase. Destruction ends the scored run. [Route and encounter sketch](../docs/glass-meridian.svg)

- [x] TypeScript and production build. Simulated the complete timeline, all district transitions, all three boss phases, the 10,000-point award and terminal clear state.
- [ ] Physical iPad readability, frame pacing and difficulty with the SN30 Pro.

## 2026-11-25 · Glass Meridian storyboard art · PR #1

Translated Edward’s neon storyboard into scrolling world geometry. Alternating quays carry cranes and moored ferries, rails cross in both directions, reactors use nested rings, and the gates carry a crown. Lower-intensity terrain overlays leave the restored landmarks visible. The Warden has swept armored wings, a segmented magenta core and four hull textures.

- [x] TypeScript, production build and a 101-second geometry simulation through all districts with lateral camera movement.
- [ ] Compare shot contrast over the reactor and check frame pacing on physical iPad.

## 2026-11-26 · Glass Meridian district crossings

Bound architecture and facade colors to world blocks. Opened the central avenue, added ferry cabins, radial reactor braces and gate triangulation. The four terrain frames linked in the README capture the City renderer during a simulated flight.

- [x] TypeScript, production build, finite projected coordinates, mixed architecture across all three boundaries, boss-practice opening.
- [ ] Physical iPad readability and frame pacing.

## 2026-11-26 · Moving scenery and overhead spans

Animated the dock trolley and hoist, rail carts and reactor spokes from simulation time. Crown Gate piers sit below the fighter while narrow beams interrupt its outline from above. Bridges also cross above the flight layer.

- [x] Production build, TypeScript, full-route geometry simulation and separate ground/overhead drawing checks.
- [ ] Verify the underpass illusion during combat on iPad.

## 2026-11-26 · District transition passages

Added eleven seconds of world-space transition centered at each district border. Parallel conduits follow the avenue through a gradient of neighboring facade colors. Local landmark brightness recedes toward the center of the passage, including the overhead girder backing.

- [x] TypeScript, production build, full route and boss-practice geometry checks.
- [ ] Judge the transition at flight speed on iPad.

## 2026-11-26 · Street life

Added articulated walkers on the outer pavements and two lanes of independently moving cars and trucks following the curved avenue. Muted bodywork and short headlights keep civilian traffic distinct from projectile trails.

- [x] TypeScript, production build and full-route projection checks with street traffic.
- [ ] Physical iPad scale and legibility during combat.

## 2026-11-26 · Drone and missile targeting

Drone acquisition scans run every second gameplay update. All offensive drones can share one visible enemy, and homing missiles may turn toward the sole opponent even after passing it. Missile speeds scale by 0.7, including hostile missiles. Concurrent new locks share one short two-note cue.

- [x] TypeScript and production build. Simulated a lone enemy, a second enemy entering and leaving, half-rate drone reacquisition and grouped audio events.
- [ ] Flight feel and cue audibility on iPad.

## 2026-11-26 · Warden patrols and damage feedback

Three district patrols use a 10-HP Warden in the missile-frigate slot. Both Warden classes flash a bright trace of the current hull for 85 ms after surviving damage. The Super Warden is 30% larger with scaled hit bounds and emitters. Synthesized throat modulation gives patrols a short growl and the boss a longer, lower roar.

- [x] TypeScript and production build. Exercised patrol hits, damage-stage flash textures, boss hit width and both audio buffers at 48 kHz.
- [ ] Check growl balance and hull flashes on iPad.

## 2026-11-26 · Review fixes

Chip drops skip a track that is already full, so the cannon chip after level 4 becomes a missile chip instead of an empty pickup. Reserves still start only when cannon, missiles, and four drones are all full. The cannon rests for two steps after the fourth shot. Super Warden and patrol hit width follow the drawn 104px hull (about 30px and 10px of half-width). A frame keeps up to three 50ms slices and carries the remainder. Boss practice locks the city origin at 77.4s, Crown Gate, instead of the end of the route during the side-view arrival. Destroying a patrol Warden increments the Wardens stat. The README names the missile button Y and records the 90px scout hold. `docs/power-ups.md` now points at the live rules. Version stays `0.0.0`; 0.1.0 is the recommended milestone and waits for authorization.

The Pages workflow edit is on `publish-triggering-commit`, opened against `main`: cancel an older playtest build, and check out the triggering commit. It is not part of this branch.

- [x] Vitest: 8 tests in `src/rules.test.ts`. `tsc --noEmit` with the repo flags and with `tsconfig.json`. Production build.
- [x] Chromium at 834×1112. Normal arrival origin `-2.6`, then the overhead ship over Neon Port. With cannon already at level 4, the next carrier drop was `chip-missile` and collecting it raised missiles to 1. Boss practice origin `77.4` during arrival, then the stage label `SUPER WARDEN`. `/favicon.svg` returned 200 and no other requests failed.
- [ ] iPad Safari with the Lite 2: cannon rest, the narrower Warden hits, chip value after a full cannon, Crown Gate behind boss practice, and frame pacing.

## 2026-11-26 · Roadmap

Wrote [the roadmap](roadmap.md) after a staff pass on this uncommitted tree. Phases 0–5 land the diffs, draw the city once per frame, playtest on iPad, authorize `0.1.0`, run tests on push, and tune the city only if the iPad is slow. Phases 6–9 are the later work: split `FlightScene` where a test needs a seam, rewrite the impact synth when a cue is wrong, redesign touch when the deck fails a session, and add a second stage after `0.1.0`. The next move is still phase 0. Version stays `0.0.0`.

## 2026-12-04 · Glass Meridian and Lower Valley

Extended the pre-boss route from 100 to 400 seconds across five districts. The new 80-second Lower Valley district brings the city into the fighter's flight path. Amber roofs mark the collision footprint of towers, hangars, and pylons. The route alternates open lanes and suspends missile curtains while the pilot is among the buildings. Each obstacle can deduct 250 points once, and the pause panel tracks terrain hits. The practice route starts at the valley descent and continues to the boss.

- [x] Vitest, both TypeScript checks, and the production build with the Pages base path.
- [x] Simulated the full stage in Chromium at 834 × 1112. Verified district order and boss timing, a clear lane and a collision, one penalty per obstacle, pause, parallax off, and boss practice.
- [ ] Check roof contrast and sweep timing on iPad Safari with the Lite 2 or SN30 Pro.

## 2026-12-07 · Lower Valley camera and cover · PR #3

The overhead city in [Thunder Blade’s arcade opening](https://www.youtube.com/watch?v=vKnU_68CApI) and the [M2 developer interview](https://game.watch.impress.co.jp/docs/interview/662043.html) informed the use of height-separated motion. Lower Valley now pitches during descent and climb. Its city projection banks with the fighter, and terrain translates opposite a lateral sweep. Near rooflines move farther than streets. Hazard walls project from the amber roof outlines, which remain the collision boundary as the camera banks.

- [x] Vitest, both TypeScript checks, and the Pages production build.
- [x] Chromium showed the camera response on both banks and confirmed terrain stops a cannon bolt, an incoming shot, a drone beam, and an enemy hull.
- [ ] Check depth, readability, and lateral dodge timing on physical iPad Safari with a controller.

## 2026-12-07 · Lower Valley fly-in

Reused the opening fighter model for a close, banked view during the valley descent. The city camera briefly looks down the avenue, with nearer walls and roofs sweeping around the fighter before returning to the overhead view. The model follows the player's position and the handoff finishes 1.5 seconds before the first solid roof enters.

- [x] Vitest, both TypeScript checks, and the Pages production build.
- [x] Chromium at 834 × 1112 showed the street-level perspective and confirmed steering during the dive and the return to the overhead sprite before obstacles enter.
- [ ] Check projectile readability and camera comfort on iPad Safari with the Lite 2 or SN30 Pro.

The fly-in now clears incoming fire, suppresses enemy waves and player weapons, and brings the fighter close enough to span roughly half the playfield. Steering returns for the final 1.5 seconds of the approach. Combat resumes as the rooftop run begins. Chromium verified the quiet window and handoff in both valley practice and the normal route, with active projectiles and a drone carried into the transition.

## 2026-12-12 · Lower Valley powered dive · PR #4

The close-up now sweeps from a broadside view toward the fighter's tail as the nose pitches down. Twin vector exhaust plumes grow and brighten with thrust, and a forward camera surge quickens the scenery before the overhead handoff. The scenery returns to the existing route distance without changing encounter timing.

- [x] Vitest, TypeScript checks and Pages build.
- [x] Captured Chromium frames at five intervals during the practice fly-in. Verified the close-up, visible exhaust and combat-free transition, overhead handoff and resumed enemy waves.
- [ ] Physical iPad controller and camera motion comfort.

## 2026-12-12 · Traveling drone lasers

Life Force-inspired prototype: owner selected 1 shot/s per drone and 70% of the 480px playfield (336px). Travel speed 960px/s and layered blue/cyan/white rendering are prototype choices, not measured original-game values. Existing lock acquisition and launch heading retained; beams track lateral drone motion, penetrate enemies once per shot, intercept projectiles, and terminate at terrain. Damage remains one per enemy per shot.

- [x] Source changes committed on feature branch.
- [ ] Production build, TypeScript check, automated tests and Copilot review.
- [ ] iPad Safari/controller playtest: beam visibility, cadence, terrain and balance.


## 2026-12-12 · Missile salvo prototype

Owner-selected tuning: 90° total spread, 200ms attached ignition, +150% peak exhaust, 400px/s maximum speed, 180°/s turn cap, 1.2s trail. Four upgrade levels retained with salvo counts 2/3/4/6 (previously 2/4/6/8). Guidance uses existing front-target acquisition at launch; no target means unguided spread without reacquisition. Guidance begins 160ms after release; acceleration takes 180ms. Enemy missile speed and player missile damage unchanged. Exhaust is layered vector strokes rather than prototype particles; trails disappear on impact/removal.

- [x] Source committed.
- [ ] Build, TypeScript, automated tests, Copilot review and hardware playtest.


## 2026-12-12 · Main cannon prototype

Owner-selected continuous 6 volleys/s, 1200px/s, 5° total spread, 36px visual pulse, 170% muzzle flash. Existing four-level barrel/pod progression and one damage per hit retained. Single barrel fires straight. Multi-barrel spread is symmetric across sorted muzzle positions. Collision uses swept projectile head as before; visual tail does not independently damage enemies. Flash fades over 65ms. No release version change.

- [x] Source committed.
- [ ] Build, TypeScript, automated tests, Copilot review and iPad playtest.

## 2026-12-13 · Restoration validation · PR #10

Baseline browser play on public build `27a00bc` (Neon Port): pointer steering, held fire, pause, sound activation UI; score 1600, 12 kills, 18/97 hits, 13 received. No pickups collected. Audio quality and physical gamepad not verified.

- Restored persistent target brackets before firing, rejected off-field locks, and cleared references on death and reused encounter sprites. Speech respects the audio toggle. The crosshair is clipped to the top as an indicator; no acquisition occurs above the playfield.
- Added manual/automatic deck visibility with reserved deck space to preserve the playfield position.
- Added per-class destruction counts and weapon-specific successful-shot ratios, including one successful beam per shot regardless of penetration. Bastion counts once per installation. Mission report types after the existing 5.22-second boss detonation wait.
- Added focused regression checks for crosshair geometry, target visibility, control visibility and pickup radius.
- [x] npm ci, explicit TypeScript, Vitest, production build.
- [ ] Branch browser play: local Chromium executable missing, cloud browser cannot reach local preview. No branch interactive claims.
- [ ] Physical iPad/SN30 Pro, spoken LOCK, pickup sizing, mission debrief and dense combat performance.

## 2026-12-13 · Frigate visibility repair

Edward reported intermittent invisible frigates and abrupt disappearance. Source diagnosis: `flashHull` requested missing `frigate-flash` (and `raider-flash`) textures; the 12-second timer removed the frigate at y=95. Generate matching flash textures, guard future missing textures, and use a continuous 1.2-second retreat before expiry. Retain durability, patrol speed, encounter duration and firing code.

- [x] npm ci, explicit TypeScript check, 23 Vitest tests (including texture creation and mirrored retreat), production build.
- [ ] Visual confirmation on deployed build and physical iPad Safari after authorized merge.

### Broader enemy lifecycle audit (PR #11)

- Raider snapshots its mirror state at spawn and retreats in the final 1.2 seconds of its existing seven-second pass.
- Every Striker now reaches the selected offscreen edge before expiry rather than applying a fixed offset that left trailing ships visible.
- Boss approach uses the existing three-second clearance interval to move surviving airframes offscreen; no new regular encounters or attacks during that interval.
- Invalidate target references for terrain impacts, Bastion gun destruction/removal and recycled expansion airframes. Stalker procedural opacity now derives from ascent scale, independent of its intentionally transparent simulation sprite.
- [x] TypeScript, 26 Vitest tests, production build. The new tests check Raider and Striker exits and boss-approach retreat. Pending integrated visual verification.

## 2026-12-13 · Fly-in rebased onto main · PR #4

Rebased the three fly-in commits onto `main` at `5a69cc6` (PR #11). PR #5 was not carried over; its locks, Trailing formation and power chips already landed in PR #10.

- Implementation choices: `steerShip` is still split from the combat step so steering can return at +8.5 s while combat stays off. It now uses `main`'s firing code (6 volleys/s with spread, per-drone beam cooldowns and per-weapon stats). `beginValleyFlyIn` now also clears drone beams, cannon trails, missile exhaust, the missile lock, Stalkers and the procedural enemy airframes, which did not exist when the PR was written.
- [x] npm ci, explicit TypeScript check, project `tsc`, 29 Vitest tests, production build.
- [x] Headless Chromium at 834 × 1112 with a virtual Lite 2 (stubbed `navigator.getGamepads`; B and Y held). Two runs: the full route, entered 5 s before the valley with the fighter fully armed and two drones, and valley practice. Measured: incoming fire, player shots, missiles, beams and enemies dropped to zero on entry. Fire stayed at zero with B and Y held throughout the cutscene. D-pad right held from +4 s did not move the ship until +8.5 s. Weapons, drones, pods and enemy waves resumed at +10 s. No page errors. Frames show the banked close-up with twin exhaust and the model crossfading back into the sprite.
- Observation: in both runs, about 2 s after handoff there were 12–19 enemies and up to 12 enemy shots on screen. This may feel abrupt after a 10-second quiet window. It is untuned and needs a hardware judgement.
- [ ] Physical iPad Safari with the Lite 2: camera comfort, steering handoff at +8.5 s, and density when combat resumes.
- Copilot review (2 findings, both fixed): the handoff now clears `shipHistory`, so Trailing drones no longer head back to the pre-cutscene position. The fly-in now ends any frigate pass, so its paused timer cannot block the first valley frigate. Copilot's claim that the hidden frigate could fire was wrong, because the salvo requires a visible frigate. Re-run in headless Chromium in Trailing formation with a frigate mid-pass on entry: no drone separation after the handoff, and a fresh frigate at about +14 s.
- Next question: should the first rooftop beat start lighter after the fly-in?

## 2026-12-13 · Project template applied

Merged `funkatron/project-template` (`390b47f`) into this repository's agent instructions. `AGENTS.md` now carries the template's standing practices word for word (planning, implementation, style, testing, QA, UI, usability, accessibility, localization, reviews, efficiency, coordination, definition of done), so later template changes can be brought across with a diff. The project specifics block is filled from the repository, and each line is marked *found* or *assumed*. The previous Shmup rules sit in their own section and take precedence where they are more specific. `.claude/settings.json` turns off Claude Code attribution in commits and PR descriptions, as the template requires.

- [x] Every rule in the previous `AGENTS.md` is kept, either in the specifics block or under "Shmup project rules".
- Intake answers from Edward: he is the only player (playtest build); the Lite 2 is the only test controller; WCAG 2.2 AA applies to the page UI with gameplay exempt; English now with more locales expected later; ESLint + Prettier to come in a separate PR.
- Edward's standing preference, multiple-choice questions with the recommended option first, is in the Coordination section. It is also proposed for the template in funkatron/project-template#2, so the shared sections stay identical.

## 2026-12-13 · Boss and Bastion durability

A full-route headless run on `aa2180b` showed two balance problems. The Super Warden's 400 HP fell in about 20.5 s with cannon level 2 and missiles level 3, so each attack phase lasted about 7 s. No Bastion installation was destroyed. A targeted pass with the starting cannon destroyed 6 of 16 guns, but never both guns on one roof before it scrolled away. On Edward's instruction, the Super Warden now has 600 HP and each Bastion gun 4 HP (8 per installation, previously 14). Both values are named in `src/rules.ts`. The crack stages, phase thresholds, attack speed-up, boss meter and Bastion health bar already derive from them.

- Implementation choice: the Bastion health bar now divides by the installation's total gun HP instead of a hardcoded 14.
- [x] Explicit TypeScript check, project `tsc`, 30 Vitest tests (the new durability test fails at 400/7 and passes at 600/4), production build.
- [x] Headless Chromium at 834 × 1112 with a virtual Lite 2. Boss practice with cannon 2 and missiles 3: defeated in 31.3 s. The middle phase began at 10.4 s and the final third at 21.2 s; cracks appeared at 450, 300 and 150 HP. No page errors. The Bastion pass with the starting cannon destroyed 5 installations and 13 of 16 guns.
- [ ] iPad Safari with the Lite 2: whether the longer boss fight feels earned rather than spongy, and whether Bastion roofs now feel worth targeting.
- Next question: does the final third need its own pacing change, now that it lasts about 10 s?

## 2026-12-13 · Cockpit voice clips · #17, #18

Edward heard no spoken “Lock” on iPad (#17). The call used Safari's speech engine, which stays silent when asked to speak from the game loop instead of a tap, and the `cancel()` immediately before `speak()` can also drop the line in WebKit. On Edward's choice of generated clips, the voice now plays pre-rendered clips through the same Web Audio graph as the other effects, so the sound button unlocks it, the mute silences it, and it plays when triggered. Pressing X now also names the new formation aloud, the voice half of #18. The on-screen formation label and the text under the fighter are still open in #18.

- Implementation choices: `src/voice.ts` holds the line list, the formation-to-clip map and `VoicePlayer`, which loads every clip when sound is enabled, plays at 0.8 gain, and cuts off a line still playing when the next starts. A clip that fails to load is skipped with a console warning and tried again on the next unlock. A line asked for before its clip decoded waits and plays when the clip arrives, unless a newer line replaces it, more than 0.5 s has passed, or sound is muted (Copilot review). The one-shot synthesized lock tone still plays as before.
- Voice source: [Piper](https://github.com/OHF-Voice/piper1-gpl) with the [LJSpeech high voice](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/ljspeech/high), trained on the [public-domain LJ Speech dataset](https://keithito.com/LJ-Speech-Dataset/). `scripts/generate-voice.sh` regenerates the clips: pitch down 14%, tempo up 8%, a 300–3,400 Hz radio band, light bit crush, a 28 ms slap echo, trimmed silence with a 30 ms fade-out, and loudness at −16 LUFS. Measured: seven MP3 clips, 0.16–0.52 s, 32 KB in total. Vite inlines the six under 4 KB into the bundle.
- Measured: a full stop after each word (“Lock.”) produced a distinct release burst for the final K; the bare word did not.
- [x] Explicit TypeScript check, project `tsc`, 36 Vitest tests, production build. The six voice tests use a fake audio context and loader. Each fails against a deliberately broken player or a missing clip.
- [x] Headless Chromium at 834 × 1112 with a virtual Lite 2, dev server: after Sound on, all seven clips loaded. Two X presses said “Free” then “Defensive”, matching the label. A fresh lock said “Lock”. After muting, X played nothing. No new console warnings or errors.
- [x] Production build, including CI's `--base=./`: all seven clips decoded after Sound on, with no failed requests.
- [ ] iPad Safari with the Lite 2: the voice is heard after enabling sound by a tap and by a controller press; the voice character and level against combat; whether “Lock” on every new target is too chatty.
- Next question: should “Lock” play only on the first lock of a pass, like the tone, or on every new target?

## 2026-12-13 · Drone volleys follow the cannon and the drones' facing · #14, #15

Edward heard “Lock” and the formation call-outs on iPad Safari and approved the voice clips. He noticed the drones still fire forward in most formations. On his choices: drones now fire along their own facing in every formation (#14), and all drones fire together only while the cannon is held, keeping the approved one volley per second (#15). Spread's rear pair fires diagonally backward.

- Implementation choices: `src/drone-fire.ts` holds the shared volley timer and the beam heading. The timer keeps running while the cannon is released, so tapping B cannot beat one volley per second. It restarts only when a drone fired, so Free and Defensive drones still fire as soon as they acquire a target. The per-drone cooldown map is gone. Formation facings were already set by `updateDrones` (Ahead and Trailing up, Spread at ±45° and ±135°, Roll outward with the orbit); `fireBeam` used them only for Free and Defensive.
- [x] Explicit TypeScript check, project `tsc`, 41 Vitest tests, production build. The five new tests cover the volley timer (immediate first volley, one per second, nothing while released, no gain from tapping, firing once a target appears) and the heading, including backward.
- [x] Headless Chromium at 834 × 1112 with a virtual Lite 2 and four drones. With B released, Spread fired nothing in 2.5 s. With B held, Spread fired all four drones together along the four diagonals, about 1.02 s apart. Ahead fired straight up. Roll fired outward in opposite directions as the orbit turned. No page errors.
- [ ] iPad Safari with the Lite 2: whether drones tied to B feel right, whether Roll's outward fire is useful, and whether Spread's backward fire earns its place.
- Next question: should Trailing drones fire the way the fighter moved, rather than straight up?

## 2026-12-13 · Opening and valley build-up, larger enemies

Edward found too many enemies at the start and after the valley descent, and the non-scout enemies too small. Every 10-second pass replayed the full script from the first second: 20 scouts in four flights, the carrier, a raider, a seven-ship striker squadron and, at 4 s, the frigate. A simulated census counted 14–16 enemies on screen within 5 s of the start and 10–20 in the first half-minute of valley combat.

- On Edward's choices: a new table in `src/encounters.ts` sets which enemies each pass may show. The route opens with two light passes (two flights of three scouts), adds the raider, then the carrier, then the frigate one pass at a time, and reaches the full script on pass 6 (50 s). After the valley fly-in: light scouts, then stalkers and roof guns, then the full script, with the Reaper moved from route 180 s to 190 s. The demo keeps the full script for its lessons.
- Sizes, measured before → after in playfield pixels: raider 34 → 48, carrier 40 → 48, stalker 36 → 48, frigate 40 → 60; scouts stay 24. Hit areas (width and, after Copilot's review, height), lock brackets and the stalkers' shadows grow in proportion. The carrier now enters from beyond the right edge at its new width. Strikers stay 24 wide: Edward wants them small and fast, pending an interceptor redesign ([#23](https://github.com/funkatron/Shmup/issues/23)).
- Roadmap: missile lock redesign ([#22](https://github.com/funkatron/Shmup/issues/22)) and the striker redesign ([#23](https://github.com/funkatron/Shmup/issues/23)), added under "Gameplay redesigns" in `agents/roadmap.md`.
- [x] Explicit TypeScript check, project `tsc`, 51 Vitest tests, production build. The ten encounter tests cover the opening ramp, the valley ramp, the Reaper time and the sizes. The flight tests now measure "offscreen" with the raider's new half-width.
- [x] Simulated census (headless Chromium, 834 × 1112, virtual Lite 2, no input), sampled each second. Opening, after: 0–5 enemies on screen for the first 50 s (scouts from 3 s, raider from 21 s, carrier from 30 s, frigate from 46 s), then 13–16 when the full script starts at 52 s. Valley, after: 0 during the fly-in, 0–3 scouts from 171 s (several break up on the roofs), stalkers from 182 s, full density with strikers from 194 s. Measured sizes matched the table.
- [ ] iPad Safari with the Lite 2: whether the build-up feels right, whether the full script still arrives too abruptly at 50 s, and whether the larger hulls read well.
- Next question: should the jump at pass 6 be softened, for example with the strikers arriving a pass later?

## 2026-12-13 · Lint and formatting

On Edward's choices, the planned ESLint and Prettier setup is in place and enforced in CI. ESLint runs the recommended JavaScript and typescript-eslint rules; `eslint-config-prettier` turns off style rules so Prettier owns formatting. It found two problems, both fixed: an unused `hullHalfWidth` import in `src/main.ts` and an empty `catch` in `src/impact.ts`.

- Implementation choices: Prettier uses a 120-character line. Measured reformat sizes: 3,390 inserted lines at 80, 2,436 at 100, 2,022 at 120, so 120 fits the code's existing long-line style with the least churn. Markdown is not formatted. The reformat is a single commit listed in `.git-blame-ignore-revs`; run `git config blame.ignoreRevsFile .git-blame-ignore-revs` once so `git blame` skips it.
- CI's verify job runs `npm run lint` and `npm run format:check` after `npm ci`, so a lint or format failure blocks the Pages deploy like a failing test.
- [x] `npm run lint`, `npm run format:check`, explicit TypeScript check, project `tsc`, 51 Vitest tests, production build.
- [x] Measured: the minified game bundle is byte-identical before and after the reformat, once the embedded commit and build time are stripped, so the reformat changed no behavior.
- Next question: should a pre-commit hook run the formatter, or is the CI check enough?

## 2026-12-13 · Tuning panel and route timeline

Edward asked for a way to tweak enemy size and speed interactively and to read how the route is scripted without recording the screen. On his choices: both a timeline page and `npm run timeline`; sliders for enemy sizes, when each type joins, and enemy speed; a Copy values button that saves on the iPad and copies text to paste in chat; available on the deployed site only with `?tune`.

- Implementation choices: `src/tuning.ts` holds the tuning type, defaults, limits, reading saved JSON (missing or malformed values fall back, out-of-range values clamp) and the paste text. `src/encounters.ts` now takes join passes as data (`defaultJoins`); `passRoster`, `reaperTime` and the hit sizes accept tuned values, and the defaults reproduce the approved ramp exactly. `src/tune-panel.ts` builds the dialog (native `<dialog>`, labelled range inputs grouped in fieldsets, value text on each slider, a status line for copy results, a text box fallback when the clipboard is refused). `src/timeline.ts` builds the per-pass table for `timeline.html` and `scripts/timeline.mjs`.
- Speed scales how fast each enemy flies its path; firing cooldowns stay in real seconds. Limits are 0.75–2× so the slowest stalker wave and striker squadron still clear before the next one. Changes apply on restart, so no enemy resizes mid-flight. Without `?tune` saved values are ignored. Bastion guns keep the default scout hit area when the scout size is tuned.
- CI and the explicit type check now include `src/timeline-page.ts`. ESLint allows `console` in `scripts/`.
- [x] `npm run lint`, `npm run format:check`, explicit TypeScript check, 68 Vitest tests, production build with `--base=./`. New tests: saved-tuning reading (defaults, partial, clamping, rounding), paste text, tuned join passes (including the Reaper), tuned hit sizes, and the timeline rows and markdown.
- [x] Headless Chromium at 834 × 1112, dev server. Without `?tune`: no Tune button and default sizes, even with saved values. With `?tune`: the dialog opens with focus inside, sliders step by keyboard (frigate 60 → 72, raider join → pass 0), values save, Copy values put the expected text on the clipboard, Escape closes and returns focus to Tune, restart flew a 72 px frigate and a raider in pass 0, and Reset restored the defaults. Measured at 2.02 s into a pass: carrier x 233 at 1× and 79 at 2×; first scout x 128 and 273. All speeds at 0.75× and at 2×, 25 s of valley combat each: strikers, stalkers, raider and frigate all appeared, no page errors. Built preview: the panel's timeline link and the page's back link work under the relative base. The only console messages were the existing autoplay and SwiftShader notices.
- Copilot review (5 findings, 4 fixed): the Reaper now arrives with the valley full-script join even when the stalkers join later; the timeline counts a side tower in every pass it is on screen, not only the pass it enters (pass 19 and 22 now show roof guns); Reset removes the saved tuning, so the timeline page reports defaults; the Tune button is 44 px tall, which leaves the playfield at the same position (measured 80.75 px). Not changed: the claim that an opening join of 9 or 10 overlaps the valley fly-in. The fly-in is pass 16, so opening joins up to 10 end before it. Two new tests failed before the fixes and pass after; 70 tests in all.
- [ ] iPad Safari: the panel's layout and slider feel with touch, Copy values in Safari, and the timeline page.
- Next question: should the timeline page also show tuned speeds and sizes, or stay about who flies when?

## 2026-12-13 · Sharp rendering at device resolution (#19)

Edward chose #19 next. The game drew a 360 × 480 canvas that CSS stretched about 2× on the iPad (about 4× in device pixels), so vector lines looked soft. On the option recommended in the issue, the canvas is now drawn at a whole multiple of the playfield and the main camera zooms by the same multiple, so game coordinates, speeds and hit areas are unchanged.

- Implementation choices: `src/resolution.ts` picks the multiple once at load: the playfield's CSS scale × `devicePixelRatio`, rounded up, from 1 to 4. `?res=N` overrides it for comparison. `FlightScene.create` zooms and centres the main camera. Nothing else needed changing: the HUD is DOM, touch steering reads DOM coordinates, and no code reads the camera or canvas size. The build line shows `render ×N`. Rotating the iPad keeps the multiple chosen at load; CSS rescales as before. Traced textures stay baked at 3×, so sprites are upsampled slightly at ×4; raising that is a follow-up only if they look soft.
- [x] `npm run lint`, `npm run format:check`, explicit TypeScript check, 75 Vitest tests (5 new for the scale choice: iPad portrait, small 1× display, cap, missing size, override), production build with `--base=./`.
- [x] Headless Chromium at 834 × 1112. At 2× density the default is ×4 (canvas 1440 × 1920); at 1× it is ×2; `?res=2` gives 720 wide. The camera's world view is 0, 0, 360, 480 in both ×1 and ×4, and the ship at world (180, 360) is drawn at the same CSS position (352, 704). The playfield's top stays at 80.75 px. Screenshots show clean lines at ×4 where ×1 was blurred. The valley fly-in and the full boss fight ran with no page errors.
- Measured, not representative: SwiftShader software rendering fell from 61 to 7 frames per second at ×4, because its cost grows with every pixel. The iPad draws on its GPU, so the real cost is unknown until it is measured there.
- [ ] iPad Safari with the Lite 2: smoothness at the default ×4 compared with `?res=3` and `?res=2`, especially in Neon Port and the valley.
- Next question: if ×4 drops frames on the iPad, should the cap be 3, or should the game lower the multiple itself when frames run long?

## 2026-12-13 · Frame meter for playtests

Edward played the ×4 render build (5b856d3) on iPad Safari: "X4 seem to work pretty well. There were a couple points of slowdown, but it worked well on this iPad." He placed the slowdowns in the valley. On his choice, ×4 stays the default and a frame meter shows where frames drop before anything changes.

- Implementation choices: `src/frame-meter.ts` counts frames per second and the slowest frame from Phaser's unsmoothed `game.loop.rawDelta`. It ignores gaps of a second or more, such as returning to a hidden tab. A second is slow when its slowest frame reaches 34 ms, two 60 Hz frames. The meter keeps the 24 slowest seconds. With `?tune` only, the score row shows `N fps · M ms`; that row has spare room, so the header and playfield keep their positions (measured top 80.75 px). **Copy values** adds the slow moments, joining back-to-back seconds into spans with route time and district. The opening fly-in is labelled as such, because the route clock has not started.
- [x] `npm run lint`, `npm run format:check`, explicit TypeScript check, 85 Vitest tests (10 new: per-second counts, slow threshold, keeping the worst, ignoring long gaps, spans, district crossings, the fly-in label), production build with `--base=./`.
- [x] Headless Chromium, SwiftShader at ×2, entering 2 s before the valley: the readout showed `21 fps · 67 ms`, and Copy values listed `opening fly-in: as low as 15 fps` and a span from 2:38 to 2:45. Without `?tune` there is no readout. No page errors.
- [ ] iPad Safari with the Lite 2 at ×4: play through the valley with `?tune`, then paste Copy values in chat.
- Next question: once the slow spots are known, is it the valley's 3D buildings, the stalker shadows, or the number of glowing sprites?

## 2026-12-13 · Destructible valley buildings (#26)

Towers and hangars now take damage from cannon bolts (1), missiles (3) and drone beams (1 per beam, once per building). At 50 HP a building sags into the street over 0.8 s. Its outline flashes, its edges break into falling segments, and a low dust ring spreads at the base. It leaves a rubble outline that the fighter, enemies and shots pass through without a penalty. A tower scores 500 and a hangar 300. Roof guns on a fallen tower fall with it and score their own 400. Pylons stay solid. All of these values are Edward's choices from 2026-12-13 ([#26 comment](https://github.com/funkatron/Shmup/issues/26)). The rules live in `ValleyBuildings` in `src/valley.ts`, and the collapse and rubble are drawn in `src/valley-view.ts`.

- [x] Unit tests (`src/buildings.test.ts`, 10 tests): the killing hit happens once at 50 HP, missile damage is 3, pylons can't be damaged, the points, reset, fallen buildings drop out of collision, and the collapse timing. Full suite, lint, format check, TypeScript check and production build all pass.
- [x] Simulated (headless Chromium, 834 × 1112, ×1): with the cannon at max level, holding fire under the first valley building brought it down in about 3 s of fire. It scored +500, then the fighter flew over the rubble with no terrain hit. Screenshots at 0.1, 0.4 and 1.0 s showed the sag, the dust and the rubble. Collapsing a tower carrying two live roof guns zeroed the guns and added +900 (500 + 400). No page errors.
- **Measured:** with the base cannon, holding fire on a tower dealt about 22 of its 50 HP before it scrolled past. Base weapons can't fell a building in one pass; upgraded weapons can. Whether that is the right balance needs a playtest.
- [ ] iPad Safari with the Lite 2: does the collapse read clearly at speed, does it cost frames in the valley (check the `?tune` frame meter), and is 50 HP right?

## 2026-12-13 · Tuned enemy defaults and the first iPad frame-meter run

Edward flew build `0d24b09` on iPad Safari with the Lite 2 using `?tune`, at render ×4, and pasted **Copy values**.

**Adopted defaults (Edward's choice).** The raider is now 60 wide (was 48), the stalker 56 (was 48) and the frigate 72 (was 60). Strikers fly their path 1.35 times faster (new `defaultSpeeds` in `src/encounters.ts`). Hit areas grow with each hull as before. The tune panel's sliders and **Reset to defaults** now use these values.

**Measured slow moments (iPad, one run).**

| Moment | Lowest fps | Slowest frame |
| --- | --- | --- |
| opening fly-in | 27 | 193 ms |
| 0:03 Neon Port | 59 | 38 ms |
| 1:20 Switchyard | 55 | 77 ms |
| 4:18–4:20 Arc Reactor | 35 | 98 ms |
| 5:00 Arc Reactor | 57 | 55 ms |
| 5:20 Crown Gate | 42 | 105 ms |
| 5:32 Crown Gate | 47 | 71 ms |
| 6:20 Crown Gate | 53 | 73 ms |
| 6:40 Crown Gate | 61 | 34 ms |

The Lower Valley no longer appears in the list. The worst dips now come in the dense late passes, each with the full script plus stalkers and a missile curtain. Edward chose to leave frame rate alone for now. The next unresolved question is whether to profile those passes or to try render ×3.

- [x] `npm test` (98 tests; the size tests now assert the new widths, and new tests pin the adopted sizes and the striker speed that play, Reset and Copy values use), lint, format check, TypeScript check, build.
- [x] Simulated (headless Chromium, 834 × 1112, ×1): the 70-second opening and 40 seconds of the valley drew the raider at 60 and the frigate at 72; `?tune` sliders showed 60, 56, 72 and ×1.35; no page or console errors.
- [ ] iPad: do the larger hulls and faster strikers feel right without the tune panel?

## 2026-12-13 · Redrawn older enemies with fitted hit boxes

Edward preferred the newer filled airframes (striker, stalker, Reaper) to the older traced outlines, so the scout, raider, carrier, frigate and Warden were redrawn in that style. First the designs went on an [art board](https://claude.ai/artifact/VgV6jVGdtmN99E1CPjNh3a), which shows each enemy now, as proposed, and both at game size. Edward approved the designs ("Those look great") and asked for the hit boxes to fit them.

- **Art (implementation choice):** `src/hull-art.ts` holds each hull as shapes in one 100-unit drawing space. It paints them into a canvas texture once at start-up (`prepareHulls` in `src/beam.ts`), so each enemy still costs one sprite per frame. Textures are painted at four times the default width for render ×4. The Warden has its three crack stages (wing panels break left, then right, then the core), and the raider, frigate and Warden have white hit flashes. Hulls draw with normal blending, so the fills cover the scenery; traced art stays additive.
- **Size:** each enemy's drawn width is now its hull's width, without the engine flames, so the tuned widths (raider 60, frigate 72, and so on) still mean the ship itself.
- **Hit boxes:** each hit box is 85% of its hull's width and height, centred on the hull, so a shot that only grazes a wingtip misses. The roof guns keep 18 × 24 and the Reaper 80 × 44.6, because neither was redrawn. The patrol and Super Warden hit boxes moved from the whole sprite to the same 85% fit.
- **Measured (simulated):** at default sizes the hit boxes are scout 20.4 × 23.2, raider 51 × 40.8, carrier 40.8 × 29, frigate 61.2 × 62.7, patrol 102 × 54.9 and Super Warden 255 × 137.3. The simulated boss fight (cannon 2, missiles 3) took 29.3 s, against 31.3 s with the old full-sprite box. Crack stages came at 450, 300 and 150 HP as before.
- [x] `npm test` (119 tests). New `src/hull-art.test.ts`: each texture is centred on its hull with room for flames, each hull paints centred in its canvas, scout and carrier noses lead along their flight, the flash is all white, the Warden frame is stable across damage stages, and each hit box sits inside its hull and scales with width. The encounter tests now assert the fitted boxes. Lint, format check, TypeScript check and build pass.
- **Copilot review (PR #32):** Copilot read the paint transform (translate by the centre, then rotate) as drawing the scout off-centre. Traced and tested: canvas `rotate(-90°)` maps (x, y) to (y, −x), the same turn `textureFrame` measures, so translating by the turned centre after rotating centres every hull. A new test tracks the canvas transform and checks each hull paints centred; Copilot's proposed order fails it for the scout and carrier. `hullFit` is now cached per kind, because hit tests and the boss's per-frame scaling call it constantly.
- [x] Headless Chromium at 834 × 1112, ×2: screenshots with hit boxes outlined over each enemy in flight, a staged gallery, and the Super Warden fight. No page or console errors.
- [x] iPad (Edward, 2026-12-14): "The redrawn enemies and their hit boxes seemed great."

## 2026-12-14 · New district backgrounds behind `?backgrounds=new`

Edward asked for a preview to try the proposals on the level-background [art board](https://claude.ai/artifact/U5kKqynVqtbNpg1B8ydxoN). This lands the five district scenes in the game behind a URL switch, so the traced city stays the default until he chooses.

- **Implementation choice:** `src/scenery.ts` describes each 96-unit city block as plain shapes (ground shapes, solid prisms, line segments, overhead bands) for its district. `City` keeps its projection, scrolling, district borders and valley camera, and paints those shapes with normal blending when `?backgrounds=new` is set. The folds, canyon walls, ledges and bridge truss stand down in that mode, because each district brings its own ground and overhead pieces.
- **Districts:** Neon Port has a water channel down the lane, container stacks on the quays, warehouses with sign bars, moored ferries and a gantry crane over the water. The Switchyard has six tracks with ties, wagons on the sidings, sawtooth sheds, turntables and a signal gantry. The Lower Valley has three rock terraces each side and a dry riverbed, and the valley's own towers, hangars and pylons still come from `valley-view`. The Arc Reactor has conduits with lit junctions, stepped domes, cooling towers and one flickering arc of current. Crown Gate has a tiled plaza, crenellated walls with round bastions and banners, and the gate arch overhead.
- **Practice starts:** `?encounter=` now accepts any district (`port`, `yard`, `valley`, `reactor`, `crown`) as well as `boss`.
- **Rules kept, and tested:** no solid shape taller than a ferry deck enters the lane (85 units either side of the avenue). Tests caught the first valley terrace and the Crown Gate bastions 2 to 3 units inside it, and both moved out. Each block draws the same way every time, the valley terraces join from block to block, and each district has its own look.
- **Measured (simulated, software GL at ×1, so relative only):** frames per second, traced vs new: port 60.1 vs 60.1, yard 60.2 vs 60.1, valley 60.3 vs 59.8, reactor 58.1 vs 60.1, crown 59.6 vs 60.1.
- [x] `npm test` (135 tests; new `src/scenery.test.ts`), lint, format check, TypeScript check, build.
- [x] Headless Chromium at 834 × 1112, ×2: each district started with `?encounter=` in both styles. No page or console errors.
- [ ] iPad Safari with the Lite 2: do the districts read as places, does gameplay still read first, and does the frame rate hold, especially at the Arc Reactor and Crown Gate where Edward measured slow moments on build 0d24b09?

### Parallax layers

Edward asked for parallax scrolling in the new backgrounds. The first pass had hidden the old folds, canyon and ledge layers, so everything moved at one speed.

- **Implementation choice:** `City` now draws each district in three layers, all through the same projection, so they stay anchored as the pilot banks and during the valley dive.
  - **Deep layer** (`drawDepths`): 140 units below the street, scrolling at 0.55 of the street's speed. It shows the harbour floor through translucent water, the lower streets between viaduct decks (the yard's ballast became one deck per track), the river at the bottom of the gorge (moved down from the street), a coolant trench, and the lower town under the Crown Gate plaza.
  - **Street:** the district scenery as before.
  - **Edge towers** (`tower`): silos, water towers, rock spires, exhaust stacks and spired towers, at least 124 units from the avenue, drawn above the street. The first version used thin masts 95 to 115 units tall, which projected as long dark diagonal sticks, so they became chunky and 55 to 80 tall.
  - **Haze** (`drawHaze`): sparse, dark, translucent puffs 150 units above the street, at least 50 units from the avenue.
  - Towers and haze fade out during the valley dive, where they would fill the screen.
- **Measured (from the projection, at the middle of the screen):** relative to the street, the deep layer moves at about 0.4×, tower tops at about 1.2×, and haze at about 1.5×, rising to 1.8× near the bottom of the screen.
- **Measured (simulated, software GL at ×1, relative only):** frames per second, traced vs new: port 60.1 vs 60.1, yard 60.2 vs 59.4, valley 60.2 vs 56.4, reactor 60.2 vs 60.1, crown 60.2 vs 57.8.
- **Copilot (PR #33):** with `?parallax=off&backgrounds=new` there is no city, but the bridge truss was still hidden. The traced layers now stand down only while the filled city is drawn.
- [x] `npm test` (151 tests). The new parallax tests check that:
  - edge towers stay clear of the lane and appear every few blocks;
  - the deep layer fills the view and stays low and dim;
  - haze is translucent and stays off the middle of the lane;
  - the water and viaduct leave the lane open.

  The tower test caught valley spires 3 units inside their clearance, and they moved out.
- [x] Lint, format check, TypeScript check, build. Headless Chromium: screenshots and a real-time video of each district (`?res=1`), with no page or console errors.
- [ ] iPad: does the depth read, is the haze too much or too little, and does the frame rate hold in the valley and at Crown Gate?

## 2026-12-14 · More motion in the new backgrounds

Edward tried the new backgrounds with parallax (build bb18774): "They aren't bad, but I would like to see more motion." Asked whether that meant things moving in the districts or stronger parallax, he chose both.

- **Stronger parallax (implementation choice):**
  - The deep layer moved down from 140 to 180 units below the street and slowed from 0.55 to 0.4 of its speed, so it now moves at about 0.28× the street on screen, down from 0.4×. It draws two extra rows to reach the top of the screen.
  - Haze rose from 150 to 170 units and now rides a wind at 1.3× the ground, so it moves at about 2× the street mid-screen and faster near the bottom. It now drifts over every block instead of every other one, in smaller puffs.
- **Moving parts (implementation choice):** a new `Mover` type in `src/scenery.ts` is something that travels on its own over a layer's ground: a wagon, boat, car or pulse of light. `moverPositions` places its instances a period apart, carried by the ground scroll plus their own travel. `City` draws each instance in the frame of the block it is passing, so long trains, built wagon by wagon, follow the tracks as the avenue sways.
  - Neon Port: tugs and ferries both ways down the channel, with wakes and bow lights; the gantry crane's trolley runs a container out over the water and back.
  - Switchyard: three freight trains with lit locomotives, two of them running toward the viewer; signal lamps turning green and amber; traffic on the three streets under the viaduct.
  - Lower Valley: the river's current streaking along the gorge floor.
  - Arc Reactor: power racing along both conduits at 140 units a second; coolant pulses through the trench pipes.
  - Crown Gate: sentries with lanterns walking the wall tops in opposite directions; flapping banners; a searchlight sweeping the plaza from each bastion; traffic in the lower town. The lower town now draws one roof per lot, to keep the deep layer cheap.
- **Measured (simulated, desktop CPU, software GL, relative only):**
  - Script time per frame, mean/p95 in ms, traced vs new. `City.draw`: port 0.16/0.30 vs 0.74/1.20, yard 0.20/0.40 vs 0.85/1.40, valley 0.35/0.70 vs 0.94/1.60, reactor 0.25/0.40 vs 0.58/0.80, crown 0.19/0.30 vs 0.72/1.30.
  - Render step: port 0.44/0.70 vs 0.87/1.40, yard 0.60/1.10 vs 1.18/1.80, valley 0.61/1.00 vs 0.74/1.20, reactor 0.87/1.40 vs 1.06/1.70, crown 0.89/1.60 vs 1.32/2.40.
  - Frames per second in software GL dipped to about 50 to 55 at Crown Gate and the Switchyard, but the same machine measured the traced Crown Gate anywhere from 55 to 60, so that figure is noisy.
- [x] `npm test` (156 tests). The new tests check that:
  - mover instances are spaced and carried as intended;
  - every district has something moving;
  - movers in the lane stay low and those below stay dim;
  - wagons stay on their track with the locomotive's lamp at the front;
  - boats stay in the channel.
- [x] Lint, format check, TypeScript check, build. Headless Chromium: real-time video of each district, with no page or console errors.
- [x] iPad (Edward, 2026-12-14): asked whether there is enough motion now, whether any of it pulls the eye from enemy fire, and whether the frame rate holds at Crown Gate and the Switchyard, he answered "Motion and speed good".

## 2026-12-14 · Beams flare out of their shooters

Edward: "Beam weapons from all sides should have a delta that scales down to the size of the thing shooting it. For example, the boss Beam weapon is squared off at the beginning." In headless stills, the Warden's 70-pixel beam (charge and firing) started full width at the nose, and each drone laser started at full width on the drone.

- **Implementation choice:** a new pure module, `src/beam-delta.ts`, describes a beam that leaves its shooter as wide as the emitter that fires it, then widens linearly to full width over a flare length. `beamOutline` gives the polygon to fill and `beamWidthAt` gives the width for hit tests, so what is drawn and what hits are the same shape. The muzzle is a share of full width, so a beam fading in or out keeps its shape.
- **Emitters:**
  - Super Warden: its core diamond (14 of the hull's 104 units, about 40 of its 300 pixels), reaching the full 70 pixels 120 pixels out. The charge telegraph shows the same delta, so it still marks the true danger zone.
  - Reaper blade: its core (10 of 100 units, 8 pixels), reaching the full 19 pixels 70 pixels out. The blade starts under the hull, so the flare runs past the nose to be visible.
  - Drone lasers: the laser's 4-pixel core, reaching the full 12-pixel glow 30 pixels out.
- **Behaviour change:** near the muzzle, the Warden's beam and the Reaper's blade now hit only within their narrower drawn width (plus the same 8- and 5.5-pixel grace as before). Beyond the flare, hits are unchanged. Drone laser hits were already a line plus padding, so they are unchanged.
- [x] `npm test` (164 tests). The new tests cover the delta's widths at the muzzle, along the flare and past it, fading, a shooter wider than its beam, and outline shapes. They also check that the Warden's muzzle share matches its hull drawing.
- [x] Lint, format check, TypeScript check, build. Headless Chromium stills, before and after, of the Warden's charge and firing, the drone lasers, and the Reaper blade, with no page or console errors. The scripted headless boss fight ran to the end (defeated at 28.3 s) with no errors.
- [x] iPad (Edward, 2026-12-14): "the drone lasers are great." The Warden's beam was signed off after it moved under the hull (below).
- [x] iPad (Edward, 2026-12-14): the Reaper's blade "reads clearly", narrow at the Reaper and widening along its length. He had not noticed it on the first pass; it only swings on every third Reaper volley.

## 2026-12-14 · The Warden's beam comes from under its hull

Edward, after the beam deltas went live (ff0c7a7): "Have the boss Beam from underneath the Sprite." The beam and its charge telegraph were drawn on the boss's meter layer, above the hull, starting at the nose tip.

- **Implementation choice:** the beam and telegraph now draw on their own layer, just below the Warden (depth −0.05). They start at the centre of its core, 25 of the hull's 104 units behind the nose tip (`wardenNoseDepth`, about 72 pixels). The hull is translucent, so the beam glows through the nose. The charge ring stays above the hull and now circles the core.
- **Flare:** the beam still starts at the core's width. It now reaches full width 120 pixels past the nose (192 from the core), so the delta still shows below the hull.
- **Behaviour:** the beam aims and hit-tests from the core, so its angle to the ship changes slightly. Overhead scenery at depth 0.25 (the bridge truss, gantries) now passes over the beam, as it does over the Warden.
- [x] `npm test` (165 tests): a new test checks the core's depth behind the nose against the hull drawing.
- [x] Lint, format check, TypeScript check, build. Headless Chromium stills of the charge and firing, with no page or console errors. The scripted headless boss fight ran to the end (defeated at 29.3 s) with no errors.
- [x] iPad (Edward, live build, 2026-12-14): "The Beam looks right to me."

## 2026-12-14 · Overhead scenery fades for the boss

Edward, on iPad at Crown Gate with `?encounter=boss&backgrounds=new&tune` (build 840c5df): "Notice how the top of this arch renders over the boss Sprite." Overhead scenery (the gate arch, gantries, cranes, the old bridge truss) draws at depth 0.25, above every ship, so the fighter flies under it. That layer also covered the Super Warden. Offered two options, the boss flying above the overhead layer or the overhead layer fading for the fight, Edward chose the fade.

- **Implementation choice:** `overheadFade` in `src/scenery.ts` fades the overhead scenery out over 0.8 seconds once the Super Warden is on screen. `City.draw` takes the result as an `overhead` alpha for its overhead layer, and the traced bridge truss uses it too. The fade follows simulated time, so it holds while paused. Defeating the Warden ends the flight and freezes the scene for the debrief, so the scenery stays hidden there and returns when the next flight resets the fade.
- Ground-level scenery and the tall edge towers are unchanged; they already draw below every ship.
- [x] `npm test` (170 tests): the new tests cover no boss, fading out, staying gone through the fight, fading back, and holding while paused.
- [x] Lint, format check, TypeScript check, build. Headless Chromium: at Crown Gate with no boss, the overhead layer stays at full alpha. With the boss, in the new and traced backgrounds, it reaches 0 within about a second and stays there. No page or console errors.
- [ ] iPad: is the boss arena clean now, and does the fade read naturally as the Warden arrives?

## 2026-12-14 · Playtest loadout and invulnerable switch

Edward: "Is there a toggle to power me up?" There was none, so I offered a tune panel loadout, a `?loadout=max` link, or both. He chose both, then asked for the invulnerable switch "so it's done before we add fighter damage".

- **Device feedback, live build:** "The redrawn enemies and their hit boxes seemed great." "The drone lasers are great." He did not notice the Reaper's blade, so its check stays open above.
- **Implementation choice:** `Tuning` in `src/tuning.ts` gains `loadout` (cannon 1–4, missiles 0–4, drones 0–4) and `invulnerable`. They are saved with the rest of the tuning under `shmup.tuning`, read with the same clamping, and listed by **Copy values** when changed. `startingLoadout` gives everything at level 4 for `?loadout=max`, which works without `?tune` so a link can be shared. Otherwise it gives the tuned loadout, which is the default without `?tune`.
- **Tune panel:** a **Your fighter** section comes first, with the three sliders and an **Invulnerable** checkbox. Unlike the enemy values, fighter changes apply at once through a callback, adding or removing drones and setting the wing pods. A new flight starts from them when the fighter arrives at the end of the descent. The demo flight keeps its scripted loadout.
- **Invulnerable:** hits still flash, play their cue and count in the debrief. `terrainHitCost` in `src/valley.ts` returns 0 while it is on, so the valley's 250-point penalty is skipped. Today that is the only cost of a hit. When fighter damage arrives, it should check the same switch.
- [x] `npm test` (178 tests). The new tests cover default and saved loadouts, clamping and rounding (the cannon never drops below 1), invulnerable only for a saved `true`, `?loadout=max` overriding the tuned loadout, the summary text, and the terrain-hit cost with and without the switch.
- [x] Lint, format check, TypeScript check, build. Headless Chromium:
  - a plain link starts with cannon 1, no missiles, no drones, not invulnerable, and no Tune button;
  - `?loadout=max` starts with everything at 4 and both wing pods;
  - in the panel, setting cannon 3 and drones 2 and ticking Invulnerable applied mid-flight;
  - dropping drones to 0 removed them;
  - the values survived a reload, and **Reset to defaults** restored the defaults.
  - No page or console errors.
- **Copilot (PR #38):**
  - The Lower Valley fly-in hides the pods and drones until its handoff, but a panel change during it showed them over the fly-in model. Confirmed in headless Chromium: 2 pods and 3 drones were visible mid-cutscene. Now `setLoadout` leaves them hidden during the fly-in, and the handoff shows them.
  - The README's "without `?tune` the game flies the defaults" now also excepts `?loadout=max`.
  - With `?loadout=max&tune`, ticking Invulnerable replaced the full loadout with the panel's saved one (4/4/4 became 1/0/0), confirmed in headless Chromium. The panel now reports loadout and invulnerability through separate callbacks, so the switch keeps 4/4/4. Moving a loadout slider still applies the panel's whole loadout, which starts from the saved values rather than max.
- [ ] iPad: are the panel's fighter controls easy to use with touch, and does `?loadout=max` help with testing late encounters?

## 2026-12-14 · Building collapses look heavier

Edward, on the destructible valley buildings (#26): "The collapse speed is fine. I wish it looked more significant." The 0.8 s sink is unchanged. Before this change, a fallen tower showed a carrier-sized blast that stayed where the roof had been while the valley scrolled away beneath it, a faint dust ring, and four short crumbling edges.

- **Implementation choices:**
  - Blast:
    - A tower now gets the larger patrol-sized blast; a hangar keeps the carrier-sized one.
    - `phosphorBlast` takes an optional carry function. A building's blast is carried down at the valley's scroll speed (`scrollSpeed`, now exported from `src/valley.ts`) and sideways with the steering shift, so it stays on the building.
    - The killing hit also washes the whole roof white for 0.2 s.
  - Wreckage, drawn in `src/valley-view.ts` from a new pure `aftermath(age)` in `src/valley.ts`:
    - twelve roof slabs are thrown off the edges and arc out to land in the street (1.1 s);
    - a dust and smoke plume rises from the street toward the old roof and hangs over the rubble 1.6 s past the sink;
    - embers glow in the rubble as the dust settles.
    - Each building breaks the same way every frame, seeded by its entry time.
  - Shake: the camera shakes for 260 ms when a tower falls and 180 ms when a hangar falls. Both are skipped when the system asks for reduced motion.
- [x] `npm test` (182 tests). The four new `aftermath` tests check that:
  - the plume outlasts the sink;
  - the plume never sinks, and its dust clears by the end;
  - debris lands and has faded by the time it lands;
  - embers light only once the roof is down.
- [x] Lint, format check, TypeScript check, build. Headless Chromium (834 × 1112, ×1), with the first tower felled directly, stills at about 0.05, 0.3, 0.6, 0.9, 1.4 and 2.0 s before and after:
  - the blast now rides down with the building;
  - debris and the plume are visible until about 2 s.
  - The camera shakes with no motion preference, and does not shake with reduced motion emulated.
  - No page errors.
- **Copilot (PR #39):**
  - The blast took the building's sideways shift only at the killing hit. Steering afterwards moves the building with `valleyShift` but left the blast behind. In headless Chromium, steering hard left after the hit shifted the building 25.2 px while the blast stayed at 0.
  - `phosphorBlast` now takes a carry function instead of a vertical drift, and the building's blast follows both the scroll and the shift. The same check now gives the blast 25.2 px.
- [ ] iPad: does a collapse now feel significant? Is the shake too much? Does the frame meter show a cost when two buildings fall close together?

## 2026-12-14 · A Tune button on every page

Edward: "Add a tune button to open the menu from the UI." Before this change, the Tune button and panel appeared only on `?tune` links, and only tune mode reads the saved values. Edward chose **Reload into tune mode** over opening the panel in place: a plain link still flies the defaults, and once the panel is open every slider and the frame meter work.

- **Implementation choices:**
  - Without `?tune`, `mountTuneLink` in `src/tune-panel.ts` puts a **Tune** button in the same header slot as the panel's own button. Its accessible name is "Tune: restarts the flight in tune mode", which still begins with its visible label.
  - Pressing it loads the same address with `tune=open`, keeping parameters such as `?backgrounds=new` and `?loadout=max`.
  - `mountTunePanel` opens the dialog for `tune=open`, then rewrites the address to `?tune=` so that a reload keeps tune mode but does not reopen the panel.
  - The address helpers (`tuneOpenUrl`, `opensOnLoad`, `settledTuneUrl`) are pure, with tests in `src/tune-panel.test.ts`.
- [x] `npm test` (186 tests, 4 new). Lint, format check, TypeScript check, build.
- [x] Headless Chromium at 834 × 1112, starting from `?backgrounds=new`:
  - the button is found by its role and name;
  - pressing it reloaded into `?backgrounds=new&tune=`, with the dialog open and focus inside it;
  - Escape closed the dialog, a reload stayed in tune mode with the dialog closed, and the Tune button then opened it in place;
  - the header buttons and the playfield (top at 81 px) kept their positions;
  - no page errors.
- [ ] iPad: does the Tune button reach the panel from a plain link?

## 2026-12-14 · The Reaper opens the valley

Edward's iPad tuning run on build 3276cbe set the valley stalkers and roof guns to pass 3 and the full script to pass 1: "I wanted the reaper to be a scary introduction to the valley." The Reaper was tied to the full-script join, so bringing it early also brought the whole swarm with it. Edward chose **Reaper alone first**.

- **Implementation choices:**
  - `src/encounters.ts`: a new valley join, `valleyReaper` (default 1), sets the Reaper's arrival on its own. `reaperTime` reads it, and it changes no roster.
  - New valley defaults: Reaper at pass 1, over light scouts; stalkers and roof guns at pass 3; full script at pass 4. Per `npm run timeline`: the Reaper arrives at 2:50, the stalkers at 3:10, and the full script at 3:20.
  - The Tune panel gains a **Reaper** slider in the valley group. "Full script and the Reaper" is now **Full script**. Paste text: "valley Reaper joins pass".
  - Saved values from before this change keep their stalker and full-script joins, and the Reaper takes its default. Edward's saved full script at pass 1 would still bring the swarm with the Reaper: press **Reset to defaults** to fly the new opening.
- [x] `npm test` (189 tests). Updated: the valley-return and timeline tests. New: the Reaper's own join, the roster's independence from it, and saved values without it. Lint, format check, TypeScript check, build.
- [x] Headless Chromium (834 × 1112, ×1), `?encounter=valley&tune=open`:
  - the sliders read Reaper 1, Stalkers 3, Full script 4;
  - the Reaper spawned at route 2:50 with no stalkers and no carrier on screen;
  - no page errors.
- [ ] iPad: is the Reaper's entrance scary enough with only light scouts around it? Are two passes alone with it the right length?

### Frame meter from the same run (logged, no action yet)

Edward chose to log these and wait for another run.

- Measured, from his paste:
  - one 646 ms frame in the opening fly-in;
  - single frames of 60–77 ms at 1:17, 3:17, 4:17, 5:17 and 6:17;
  - smaller ones at 0:01 and 0:03.
- The minute-spaced frames land on the same second of each minute. Passes are 10 s, and nothing in `src/` runs on a 60-second timer.
- Unconfirmed guesses: Safari's garbage collection, or the controller connection.
- Next question: does the next run show the same spacing, and does the fly-in frame repeat?

## 2026-12-14 · Two Reapers before the Super Warden

Edward: "I would like you to add two reapers about 30 seconds before the boss."

- **Implementation choices:**
  - `src/encounters.ts`:
    - `twinReaperLead = 30`;
    - `reaperArrivals(joins)` lists every Reaper: the valley's at its join, then the twins at 6:10, in the Crown Gate;
    - `reaperDrift` and `reaperAttackX` set where each flies.
  - Lanes:
    - The valley Reaper's lane 0 keeps the old sweep, x from 80 to 280.
    - The twins keep to the left (40–140) and right (220–320) halves, mirror each other, and stay at least a hull's width (80 px) apart, even while striking. When striking, each closes over the ship only within its own half.
  - `src/main.ts`: the single Reaper's fields became a `Reaper` record, and the scene runs one per arrival. Hits, score (750 each), the kill count, drawing, health bars and the retreat at the boss work per Reaper.
  - The second twin's first volley comes 0.5 s after the first twin's, so their attacks alternate. One growl announces the pair.
  - The twins are not a Tune setting yet.
  - A valley Reaper still alive at 6:10 keeps fighting alongside them.
- [x] `npm test` (195 tests). New tests cover:
  - the arrivals;
  - the valley join moving only the first Reaper;
  - the lane bounds and the gap between the twins while drifting and striking;
  - the timeline note at 6:10.
- [x] Lint, format check, TypeScript check, build. `npm run timeline` shows "two Reapers arrive" at 6:10.
- [x] Headless Chromium (834 × 1112, ×1), from 33 s before the boss:
  - the twins appeared at 6:10, never closer than 80 px;
  - both aimed, swept and folded their blades;
  - killing one scored 750 and left the other flying;
  - both retreated when the Super Warden arrived;
  - the valley Reaper still arrives alone at 2:50;
  - no page errors.
- [ ] iPad: is the pair readable over the full Crown Gate script, or should the twins get a lighter pass around them? Is 30 s enough time to kill them before the boss?

## 2026-12-14 · Enemy missiles with exhaust; new backgrounds by default

Edward: "I would like missile shot from enemies to look more like missiles, and to have an exhaust trail and plume similar to the fighters', but not as long" and "I want the new backgrounds to be the default".

- **Enemy missiles (implementation choices):**
  - `src/beam.ts`: the `enemy-missile` trace is now a nose cone, body, band and two swept tail fins. The baked tail line is gone, because the exhaust is drawn live.
  - `src/missile-trail.ts` (new, pure): `straightTrail` returns the fading trail behind a straight-flying missile. It lasts `enemyTrailSeconds = 0.4`, a third of the fighter missile's 1.2 s, and never reaches behind the launch point.
  - `src/main.ts`: curtain and frigate missiles carry `missileAge`. `drawEnemyMissileExhaust` draws the trail and a flickering plume in the fighter missile's colours at about half its length (8 px against 14). All of it goes into one shared graphics layer cleared each frame, so there are no per-missile objects to clean up.
  - Curtain missiles used to fall tail-first; they now point the way they fly.
  - Hit areas, speeds and damage are unchanged.
- **Backgrounds:** `cityStyle` in `src/scenery.ts` now returns the filled district scenery unless the link says `?backgrounds=old`. `?backgrounds=new` still works. README links updated.
- [x] `npm test` (200 tests; 5 new for the trail, and the background-default test updated). Lint, format check, TypeScript check, build.
- [x] Headless Chromium (834 × 1112, ×2), plain `?encounter=yard` link:
  - the filled scenery is showing;
  - a seven-missile curtain and a four-missile frigate salvo fly nose-first with plume and trail;
  - no page errors.
- [ ] iPad: do the missiles read as missiles at play speed, and is the trail the right length? Does the frame meter show a cost during curtains?

## 2026-12-14 · Design tools: level timing and enemy behavior

Edward asked for two tools he can run in chat: a level timing tool showing the chronology of events, with entries he can add, edit and remove, and an enemy behavior tool listing every enemy with editable attributes under a live preview. His choices: edits are copied as text and pasted in chat; everything on the timeline is editable; the preview shows the real enemy looping; then "We need enemy base speed in the tool", as pixels per second for every enemy.

- **Published pages** (private to Edward): [level timing](https://claude.ai/artifact/CkUQC69J46PyHjN8mcM3he) and [enemy behavior](https://claude.ai/artifact/ELczmtvsBb2hKhoCP4DxKw), both built from a129454.
- **Implementation choices:**
  - `scripts/build-tools.mjs` (`npm run tools`) writes each tool as one HTML file in `tools/dist/` (ignored by git).
  - Level timing (`tools/level-timing/page.html`): the build script lists the route's events from `src/meridian.ts`, `src/encounters.ts` and `src/valley.ts` and inlines them. Scout flights, curtains, buildings and Reapers carry exact times. Raiders, carriers, strikers, stalkers and roof guns are listed at the start of their pass, and frigates and Warden patrols on the 4-second beat.
  - Enemy behavior (`tools/enemy-behavior/tool.ts` and `page.html`): bundles the game's `hull-art.ts`, `enemy-art.ts`, `encounters.ts` and `rules.ts` for the art, sizes, speeds and hit points. The flight and attack rules are restated from `src/main.ts` with each constant as a slider, so the tool must be updated by hand when those rules change.
  - Base speed is the average travel speed along the path, measured from the tool's restated paths. Scouts, the carrier and roof guns use the game's literal speeds.
  - Some sliders reach beyond the game, for example several shots for the raider. A pasted change of that kind needs new game code.
  - `esbuild` is now a direct dev dependency (0.28.2, MIT), the version Vite already installs, because the build script imports it.
  - ESLint allows `any` in `tools/**/*.ts`: the preview keeps free-form state per enemy and passes a canvas stand-in for Phaser's Graphics.
- **Copilot (PR #41):**
  - The frigate's first salvo, and the first attacks of the raider, Warden patrol and Reaper, were also held back by a fixed time, so their "first attack after" sliders did nothing below it. The fixed times are gone; the sliders' defaults are the game's values.
  - The tool's flight paths moved to `tools/enemy-behavior/paths.ts`. `paths.test.ts` checks that the raider, frigate and striker paths at their defaults match the game's `raiderPosition`, `frigatePosition` and `strikerPosition`.
  - Not changed: scouts, the carrier and roof guns already show their speed as **Base speed**, using the game's literal pixels per second.
  - Second review: a slider change was saved and shown but never reached the preview, because the input handler's event parameter shadowed the values the preview flies. The parameter is renamed. Headless check: setting the frigate's sweep to 0 narrows the moving pixels from 12–335 to 127–217 of 345.
  - Second review: the stalker preview now starts on the game's first-wave sides and mirrors the formation on each loop, as `stalkerWave` does in the game. `paths.test.ts` covers the sides.
  - Also fixed: `npm run tools` sometimes printed a Vite dependency-scan error while still writing both pages. The build server no longer starts that scan.
- **Not done:** the scout, stalker, patrol, Reaper and boss paths and all attack timings have no tests, because the game keeps those rules inline in `src/main.ts`. The restated behavior was not compared frame for frame with the game.
- [x] Lint, format check, `npm test` (205 tests, 5 for the tool's paths), build, `npm run tools`.
- [x] Headless Chromium on the pages built from the repo:
  - level timing: add, edit, remove, undo, copy and reload at 720 px and 390 px;
  - enemy behavior: all ten enemies opened, a base speed changed and reset;
  - no page errors.
- [ ] iPad and the Claude app: do both tools work by touch, and does Copy changes reach the clipboard?

## 2026-12-15 · Patrol Wardens take 100 HP

- **Asked for:** Edward's first paste from the enemy behavior tool, build e94c2e2: "Warden patrol: Hit points: 100 (game 50)".
- **Changed:** `patrolWardenMaxHp = 100` and `patrolWardenCrackedHp = 24` in `src/rules.ts` replace the literal 50 and 12 in `src/main.ts`. The damage speed-up and the health bar scale with the new maximum, so a patrol speeds up and cracks at the same share of its armor as before. The tool's default reads the same constant.
- **Implementation choice (mine):** the cracked-hull threshold moved from 12 to 24 to keep its share. Edward asked only for the hit points.
- **Not changed:** the 2200 score, the Reaper (50 HP) and the Super Warden (600 HP).
- **Copilot (PR #42):** the first test only checked the two constants. The health bar, the damage speed-up and the cracked hull now come from `patrolWardenCondition(hp)` in `src/rules.ts`, which the scene calls and four tests cover. A doubled "from" in the gameplay specification is fixed.
- [x] Lint, format check, type check, `npm test` (210 tests), build, `npm run tools`.
- [x] Headless Chromium, 834 × 1112, before the Copilot change: a patrol Warden enters with 100 HP and a full bar; no page errors.
- [ ] iPad: are the six patrol fights the right length at 100 HP, with the starting loadout and with a full one?

## 2026-12-15 · Weapons tool: missiles

- **Asked for:** "I like a tool to tweak our weapons, in particular right now I want to tweak how the missiles work." Edward chose missiles now with the other weapons next, and a preview with targets he can pick.
- **Tool:** [Surrender weapons](https://claude.ai/artifact/8zn78bcZkWFaqsnp3PYhbM), source in `tools/weapons/`, built by `npm run tools`. The fighter fires volleys on a loop at a hovering, sweeping or Warden-sized target, or at nothing. 19 sliders cover the volley, flight, homing, damage and exhaust. **Copy changes** gives text to paste in chat. Saved in the browser under `surrender.weapons.v1`.
- **Game change, no change in behavior intended:** the fighter missile's numbers and rules moved from literals in `src/main.ts` to `src/missile-flight.ts` (`missileRules`, `missileVolley`, `missileSpeed`, `missileBearing`, `missileTurn`, `missileExhaustPower`). The game and the tool run the same functions, so a pasted change is an edit to `missileRules`. 12 tests pin the current values.
- **Implementation choices (mine):**
  - The cannon and drone lasers appear as disabled buttons, not as a list page, because only one weapon is editable.
  - The preview locks a target the way the game does: only once the crosshair has touched it. The targets are stand-in shapes, not enemy art.
  - A volley of one missile now flies straight ahead. The old formula divided by zero there; the game never launches one today.
- **Seen in the preview at the game's values:** at level 2, the two outer missiles of a volley circle a hovering target 160 px ahead without hitting it, because a 180°/s turn at 400 px/s is a 127 px turning radius. Not checked against the game on a device.
- [x] Lint, format check, type check, `npm test` (222 tests), build, `npm run tools`.
- **Copilot (PR #42):** a saved preview level that is not a number (a stale or hand-edited save) stopped the preview firing; it now falls back to level 2. The README said "Both" for three tools.
- [x] Headless Chromium on the built page, 834 × 1112 and 390 × 844: all four targets, level buttons, two sliders changed, copy, reload and reset; no overflow, no page errors.
- [x] Headless Chromium on the game with a full loadout: level 4 launches 6 missiles a volley, missiles hit enemies, no page errors. Homing in the game was not observed in this run.
- [ ] iPad: do missiles launch, home, hit and burn out as before? Does the tool work by touch, and does **Copy changes** reach the clipboard?

## 2026-12-15 · Missile radar replaces the crosshair

- **Asked for:** no missile crosshair until the fighter has a missile power-up, and a "missile radar" in its place: a cone from the nose out to 40% of the screen height, with a line sweeping back and forth and a pulse timed with it. Edward also chose several locks at once, with a volley's missiles split among them.
- **Art board:** [Surrender missile radar art board](https://claude.ai/artifact/Hr2jNYmM724bjkjUE42sDg). Edward's picks: A2 (35° cone), B2 (fading wedge behind the line, an arc that travels out each pass), C2 (1.0 s a pass), D1 + D3 (corner brackets and a dashed line from the fighter), E1 (lock when the line crosses the enemy).
- **Changed:**
  - `src/missile-radar.ts` holds the cone, the sweep, the crossing test and `splitVolley`. 13 tests.
  - `src/main.ts` keeps a list of locks in place of one. Nothing is drawn or locked at missile level 0. A lock holds until the enemy is destroyed or leaves the playfield, as before.
  - A volley goes to the locks in turn, oldest first. A missile whose target dies flies on unguided, as before.
  - The crosshair rule and its test are removed from `src/restoration.ts`.
  - The weapons tool locks with the same radar and draws the cone.
- **Implementation choices (mine):**
  - Brackets and the dashed line use each target's existing lock colour, which its missiles are also tinted with, not the board's single orange. With several locks this shows which missile is going where.
  - The voice says "Lock" for the first lock only while none is held; the lock chime is unchanged.
  - With reduced motion the cone and the line are still drawn, because the line is how locking works; the afterglow and the travelling arc are not.
- **CI and Copilot (PR #43):** the first push failed lint in CI: the test file still imported `radarContains`, which I had removed. My local lint check had only read the last line of output, which was blank, so I reported a pass that was not one. The import is gone and lint is now checked by its exit code.
- **Copilot (PR #43), second review:** the radar sized each enemy by its half-width only, so the line could pass through the top or bottom of a tall, narrow enemy such as a roof gun without locking it. It now uses the larger of the half-width and half-height, in the game and in the weapons tool.
- [x] Lint, format check, type check, `npm test` (235 tests), build, `npm run tools`.
- [x] Headless Chromium, 834 × 1112: no radar and no locks before a missile chip; with a full loadout the radar held up to three locks at once and one volley went to two targets; missiles hit; no page errors. One screenshot checked by eye.
- [x] Headless Chromium on the weapons page: targets lock by radar; no page errors.
- [ ] iPad: is the cone readable over the city and the valley, is one second a good lock time, and do split volleys feel right against a crowd and against a single Warden?

## 2026-12-15 · Missile values from the weapons tool

- **Asked for:** Edward's paste from the weapons tool, build d99a2ed. Applied to `missileRules` in `src/missile-flight.ts`:

  | Value | Was | Now |
  | --- | --- | --- |
  | Time between volleys | 0.84 s | 1.5 s |
  | Missiles at level 1 / 2 | 2 / 3 | 1 / 2 |
  | Spread of the fan | 90° | 140° |
  | Gap on the fighter | 7 px | 2 px |
  | Ignition time | 0.2 s | 0.3 s |
  | Full speed | 400 px/s | 700 px/s |
  | Time to full speed | 0.18 s | 0.8 s |
  | Straight flight before homing | 0.16 s | 0.1 s |
  | Turn rate | 180°/s | 360°/s |
  | Trail length | 1.2 s | 0.6 s |
  | Plume length | 14 px | 12 px |
  | Extra plume at ignition | 150% | 100% |
  | Plume settle time | 0.35 s | 0.5 s |

- **Unchanged:** levels 3 and 4 (4 and 6 missiles), launch speed share (25%), damage (3).
- **Burn-out time:** the paste listed "2.86 s (game 2.86 s)". The game's value was 2/0.7 = 2.857 s, which the slider rounded on first touch. It is now 2.86 s exactly so the tool stops reporting it. Implementation choice (mine).
- **Effect to check (my arithmetic, not a playtest):** damage per second at best falls from 7.1 / 10.7 / 14.3 / 21.4 by level to 2 / 4 / 8 / 12, because volleys are slower and levels 1 and 2 carry fewer missiles. At 700 px/s for up to 2.86 s a missile can now cross the whole playfield.
- [x] Lint, format check, type check, `npm test`, build, `npm run tools`, each by exit code.
- [x] Headless Chromium on the game with a full loadout: 6 missiles a volley, missiles hit, no page errors.
- [ ] iPad: do the new missiles feel right with the radar, and is the lower damage rate what you want against the patrol Warden's 100 HP?


## 2026-12-15 · Missile radar grows with missile level · PR (this branch)

- **Asked for:** Edward wanted the radar to get stronger as missiles power up. He suggested more range and width, and set the starting width at 20°. He picked A2 B3 C1 on the [radar power-up art board](https://claude.ai/artifact/MiENf9r1jsA1yvjz8AT1MN).

  | Missile level | Cone width | Reach (share of screen height) | One sweep |
  | --- | --- | --- | --- |
  | 1 | 20° | 40% (192 px) | 1.2 s |
  | 2 | 30° | 50% (240 px) | 1.0 s |
  | 3 | 40° | 60% (288 px) | 0.8 s |
  | 4 | 50° | 70% (336 px) | 0.6 s |

- **C1:** locks still hold until the enemy dies or leaves the screen, at every level, as before.
- **Implementation (mine):**
  - `radarLevels` and `radarForLevel(level)` in `src/missile-radar.ts`. The game and the weapons tool both read them, so the tool's level buttons now change the radar too.
  - Out-of-range or malformed levels fall back to level 1 or level 4.
  - A level-up can make the sweep line jump, because its position comes from elapsed time and the new pass time.
- **Was:** 35° and 40% at every level, 1 s a sweep.
- [x] Lint, format check, type check, `npm test` (241), build and `npm run tools`, each by exit code.
- [x] Headless Chromium at 834 × 1112 with a full loadout:
  - the level-4 cone is drawn at 50° and 70%;
  - up to 3 locks at once, and a volley split across 2 targets;
  - no radar at missile level 0;
  - no page errors.
- [ ] iPad: does each chip feel like a radar upgrade? Is level 1's narrow 20° cone too hard to lock with? Does the 0.6 s sweep at level 4 read clearly?

## 2026-12-15 · Weapons tool: cannon and drone lasers · PR (this branch)

- **Asked for:** Edward asked for the cannon and drone lasers in the weapons tool, after the missiles.
- **Shared rules (implementation, mine):**
  - New `src/cannon-fire.ts`: `cannonRules` holds the shot rate, bolt speed, damage, 5° fan, twin-barrel gap, pod offsets and streak length. `cannonPod`, `cannonPods` and `cannonVolley` place the barrels.
  - `droneRules` in `src/drone-fire.ts` holds the volley time, beam length, beam speed and damage. `droneVolley` takes the rules.
  - `src/main.ts` now reads these in place of its literals. Every value is unchanged, so the game plays the same.
- **Tool:**
  - Missiles, Cannon and Drone lasers tabs. Cannon has 7 sliders and Drone lasers has 4. Level buttons 1–4 set the barrels or the number of drones.
  - Copy changes lists every edited weapon under its own heading. Saved edits are kept per weapon under the same `surrender.weapons.v1` key.
  - In the preview the cannon fires continuously.
  - Preview drones fly in a fixed row and fire straight ahead, because the game's formations and aiming are not modelled. Damage per second therefore reads lower than in a fight where drones aim at the target.
- [x] Lint, format check, type check, `npm test` (249), build and `npm run tools`, each by exit code.
- [x] Headless Chromium, tool at 834 × 1112 and 390 × 844:
  - all three tabs fire and kill the target;
  - no horizontal overflow;
  - copy, reload and reset work;
  - no page errors.
- [x] Headless game with a full loadout, cannon held for about 6 s:
  - 148 bolts from 4 barrels (about 6 shots a second);
  - 28 beams from 4 drones;
  - pods at ±15 px, 3 px below the fighter;
  - no errors.
- [ ] iPad: the cannon and drone tabs by touch.

## 2026-12-15 · Cannon and drone laser values from the weapons tool · PR #46

- **Asked for:** Edward's paste from the weapons tool, build 9a18a99. Applied to `cannonRules` in `src/cannon-fire.ts`:

  | Value | Was | Now |
  | --- | --- | --- |
  | Shots a second | 6 | 4 |
  | Bolt speed | 1200 px/s | 1500 px/s |
  | Gap between the twin nose barrels (level 4) | 8 px | 14 px |
  | Wing pod distance from the fighter | 15 px | 21 px |
  | Bolt streak length | 36 px | 59 px |

- **Drone lasers,** from Edward's second paste of the same build. Applied to `droneRules` in `src/drone-fire.ts`:

  | Value | Was | Now |
  | --- | --- | --- |
  | Beam speed | 960 px/s | 1800 px/s |
  | Beam length | 336 px | 240 px |

- **Unchanged:** cannon damage (1) and the 5° fan; drone volley time (1 s) and beam damage (1).
- **Drone effect (my reading, not a playtest):** a beam now reaches the top of the screen from the fighter's usual height in about 0.23 s instead of 0.44 s. It is shorter on screen, so it vanishes sooner after it passes.
- **Pods:** the wing pod sprites move out with the barrels, so the bolts still leave from the pods.
- **Effect to check (my arithmetic, not a playtest):** best-case cannon damage per second falls by a third, from 6 / 12 / 18 / 24 to 4 / 8 / 12 / 16 by level. Towers (50 HP) take about 3 s at level 4, up from about 2 s.
- **Docs:** the README's B row said "six" volleys and now says four. That row also says the third chip "increases the firing rate", but the code has never changed the rate by level. Edward chose to fix the README, which now says the rate is the same at every level.
- [x] Lint, format check, type check, `npm test`, build and `npm run tools`, each by exit code.
- [x] Headless game with a full loadout, cannon held for about 6 s: 100 bolts from 4 barrels (about 4 shots a second), pods at ±21 px, drones still firing once a second, no errors.
- [ ] iPad: the cannon's feel at 4 shots a second, whether the wider pods read well, and how the faster, shorter drone beams look.

## 2026-12-15 · Missiles: locked and unlocked modes · PR #46

- **Asked for:** Edward wanted missiles to have two modes. With a lock, they home as before. Without one, they fan out as before, then straighten and fly forward after a moment. He wanted the tool to tune it.
- **Implementation (mine):**
  - New rules in `missileRules`: `straightenDelaySeconds` and `straightenDegreesPerSecond`.
  - New function `missileStraighten` turns an unlocked missile back to heading 0 once the delay has passed. The game and the weapons tool both use it.
  - A missile whose target dies or leaves mid-flight also straightens. My choice, because it has lost its lock.
- **Starting values (mine, for Edward to tune):** 0.25 s of fan flight, then 240°/s. The outer missiles of a level-4 volley (70°) are straight about 0.3 s after that.
- **Tool:**
  - New "Without a lock" sliders. A straightening turn rate of 0 gives the old fan-only flight.
  - New Radar on/off button for missiles. With the radar off the target is never locked, so the unlocked mode shows against it. The setting is remembered.
- [x] Lint, format check, type check, `npm test`, build and `npm run tools`, each by exit code.
- [x] Headless tool at level 4 with the radar off: missiles leave at ±70°, ±42° and ±14°, then turn in 24° every 0.1 s after the delay. Radar on still locks and kills. Copy lists the new slider. No errors.
- [x] Headless game, full loadout, one volley with locks cleared: headings ±70/±42/±14°, then ±54/±26/0°, then straight ahead within about 0.6 s of launch; no errors.
- [ ] iPad: does the unlocked volley feel right, and is 0.25 s then 240°/s the right shape?

## 2026-12-15 · Radar pulse replaces the sweeping line · PR #46

- **Asked for:** Edward was thinking of dropping the sweeping line and letting the arc that comes out of the nose start each lock. He found the line too obvious and an odd mechanic.
- **Implementation (mine):**
  - In `src/missile-radar.ts`, `radarPulse`, `radarPulseSpan` and `radarReaches` replace `radarSweep` and `radarCrosses`.
  - An enemy locks when the arc passes its distance from the nose while it is inside the cone. It still treats the enemy as a circle covering the larger of its half-width and half-height.
  - Pulse timing per level is the old pass time, renamed `pulseSeconds` (1.2 / 1.0 / 0.8 / 0.6 s). The arc reaches the rim in 80% of that time and rests there until the next pulse.
  - The game and the weapons tool use the same functions.
- **Look (mine):**
  - The line and its afterglow wedge are gone.
  - The arc is drawn brighter and thicker than before (2 px, full strength), with four fading trail arcs behind it. It dims to 30% as it reaches the rim.
  - With reduced motion the arc still shows, without the trail, because locks now depend on it.
- [x] Lint, format check, type check, `npm test` (256), build and `npm run tools`, each by exit code.
- [x] Headless game with a full loadout:
  - up to 3 locks at once, and a volley split across 2 targets;
  - 6 hits of 18 fired;
  - no radar at missile level 0;
  - no errors;
  - one screenshot checked by eye: cone, pulse arc with trail, lock brackets and dashed line.
- [ ] iPad: does the pulse read as the thing that locks? Is locking now too slow or too quick for enemies near the nose, since the arc passes them early in each pulse?

## 2026-12-15 · Missile fan grows by layers; volleys fire on a lock · PR #46

- **Asked for (Edward):**
  - The fan should get wider with missile level: level 2 fires the two inside missiles, level 3 adds an outer layer, and level 4 adds another.
  - He wants to try missiles firing automatically when a lock is acquired.
- **Fan (implementation, mine):** `missileVolley` now spaces neighbours by the spread divided over the largest volley (140° / 5 = 28°). Level 1 fires straight ahead, level 2 at ±14°, level 3 adds ±42°, and level 4 adds ±70°. Before, every level spanned the full 140°, so level 2 fired at ±70°.
- **Fire on lock (implementation, mine):**
  - New rule `fireOnLock` (on). While the radar holds at least one lock, volleys fire by themselves at the usual 1.5 s rate.
  - The Y button still fires, so unlocked volleys are still possible by hand.
  - I read "when a lock is acquired" as "while a lock is held". Firing only once per new lock would leave a locked Warden unanswered after the first volley. Reported to Edward as my reading.
- **Tool:**
  - New "Fire by itself while a lock is held" switch (On/Off) under Volley. With it on, the preview fires only while locked. With it off, the preview holds Y as before.
  - The spread slider's label says it sets the largest volley.
- [x] Lint, format check, type check, `npm test` (258), build and `npm run tools`, each by exit code.
- [x] Headless game, full loadout, no input for 1200 frames: 48 missiles fired, all while a lock was held and none without; 10 hits; up to 3 locks; no errors.
- [x] Headless tool:
  - headings by level are 0°; ±14°; ±14° and ±42°; ±14°, ±42° and ±70°;
  - with the radar off and the switch on, nothing fires;
  - with the switch off, a volley fires;
  - copy lists the switch;
  - no errors.
- [ ] iPad: does auto-fire feel right, or does it take away the choice of when to shoot? Is level 2's narrow ±14° pair useful without a lock?

## 2026-12-15 · Drone formation strip · PR #46

**Request.** Edward: "having some kind of UI element that shows the current formation of the drones. I would prefer that it shows up towards the bottom and is drawn in the style of the game." Until now the only display was the name on the touch deck's X button, which a controller player never sees.

**Implementation choices (mine, open to change).** A strip of six pictograms, 20 px boxes with 6 px gaps, centred 14 px above the foot of the 360 × 480 playfield. They are in cycle order so the strip also shows what the next press of X gives. Each draws the fighter, four drone pips, and one distinguishing mark: aim ticks for Ahead and Spread, a target for Free, a shield arc for Defensive, orbit arcs for Roll, and a tail for Trailing. The current one is at full strength with a lilac underline, so it is not marked by brightness alone. The others are at 30%. The strip appears only while a drone is flying and redraws only when the formation or that visibility changes. Layouts are in `src/formation-hud.ts`. The deck label and the voice cue are unchanged.

**Checks run (simulated).** Lint, format check, compiler check and the full test suite passed, with four new tests for the strip. Headless Chromium at 834 × 1112 with a full loadout: the strip drew, the lit pictogram followed all six formations, and the console stayed clean.

**Not checked.** Nothing on the iPad. Open questions for the playtest: whether the pictograms read at arm's length, whether the strip gets in the way when flying low, and whether Edward would rather see one larger pictogram than the row of six.

**Radar pulse across a boundary (Copilot review, PR #46).** When one frame crossed from one pulse into the next, the lock check used only the new pulse's run from the nose and dropped the old pulse's run out to the rim. `radarPulseSpan` now returns every stretch the arc covered, and a frame longer than a whole pulse covers the full range. With the arc resting at the rim for the last 20% of each pulse, a normal frame could not hit this, so it mattered for long frames only. Two tests added; 264 pass.

## 2026-12-15 · Timed formation strip, Defensive delta, unlocked fire in the tool · PR #46

**Requests (Edward).** "have that strip of formations show and hide only when we change things. Show it for, say, 2 seconds until no input is received." "with defensive formation, have them form a delta in front of the fighter." "we should still be able to fire missiles when the radar has not locked onto anything."

**Strip.** It now appears for 2 s after a formation change, and restarts on each press. My addition: it also appears when the number of flying drones changes, so picking up or losing a drone shows the formation. It fades over the last 0.3 s, or cuts with reduced motion.

**Delta.** Defensive used a flat row 17 px ahead. It is now a wedge with the point forward (`deltaSlots` in `src/formation-hud.ts`): 14 px between neighbours, each rank 10 px ahead of the one outside it. Four drones sit at (±7, −27) and (±21, −17) from the fighter. The spacing values are mine. The strip's Defensive pictogram matches.

**Unlocked fire.** In the game, holding Y already fired without a lock; a headless run confirmed 6 missiles fired on a held button with no lock possible. The weapons tool was the place it could not happen: with "Fire by itself" on, its preview fired only while locked, so the unlocked fan could not be seen. With the radar switched off the preview now fires on every cooldown. If Edward saw this in the game on the iPad rather than in the tool, that needs a reproduction.

**Checks run (simulated).** Lint, format, compiler check, build and tools build passed; 268 tests. Headless Chromium at 834 × 1112: strip hidden at rest, shown after a change, hidden 2.0 s of game time later; delta offsets as above; console clean.

**Not checked.** Nothing on the iPad. Pylon redesign is tracked as a GitHub issue, linked from the PR.

**Strip during the valley fly-in (Copilot review, PR #46).** The fly-in returns before the normal update, so a strip that was showing when it began stayed on screen for the whole cutscene. `beginValleyFlyIn` now takes it down when it hides the drones. Checked by the compiler and existing tests only; not exercised in a headless run.

## 2026-12-15 · Larger lambda wing fighter, X-47B drones, wing rail launches · PR #46

**Request and picks.** Edward: "experiment with making the fighter larger and possibly do a redesign"; "have the missiles shoot from its wings or underbelly and not seem to come out of the nose"; "make the drones look like the X-47[B]. And the fighter would look more like a modern 6th or imagine 7th generation fighter." From the [art board](https://claude.ai/artifact/8uumUuWmSZFpdb1k4uHt9R) he picked A3 B3 C1 D3 D5: twice the size, lambda wing, wing rails, simplified X-47B drones at one and a half times. Reference: the [X-47B](https://en.wikipedia.org/wiki/Northrop_Grumman_X-47B) planform.

**Built.** `src/fighter-shape.ts` holds both outlines for the game and the weapons tool. `missileVolley` now returns a rail position under a wing for each missile instead of an offset along the nose.

**Implementation choices (mine, not Edward's numbers).**
- Hit area (8 px radius) and the movement clamp are unchanged, so the bigger ship is no easier to hit; its wingtips can hang 16 px off the side of the playfield at the edges.
- Cannon nose offset 15 → 28 and radar nose offset 12 → 28, to the new nose tip. Wing pod distance 21 → 32, just outside the 26 px wingtips; Edward tuned 21 for the old ship, so this needs his eye.
- Rails at 13, 18 and 23 px; the tool's gap slider now sets the 5 px between rails.
- Drone hold distances raised to clear the ship: Ahead 30 → 44, Roll 32 → 46, Spread 27 → 44, delta gap 14 → 18 and rear rank 17 → 36. Trailing is unchanged and its first drone may overlap the tail.

**Checks run (simulated).** Lint, format, compiler check, build and tools build passed; 275 tests, including new outline and rail tests. Headless Chromium at 834 × 1112: the level 4 volley sat on the rails at (±13, 1), (±18, 6), (±23, 10), pods at ±32, console clean; screenshots of Ahead, Defensive, Roll and Spread looked right.

**Not checked.** Nothing on the iPad. Open questions: whether twice is too big in a 360 px lane, pod distance, drone readability at 15 px, and whether the wingtips leaving the screen at the edges bothers him.

## 2026-12-15 · Hit areas, limits and formations for the larger fighter · PR #46

**Request.** Edward: "update things like the hitbox and drone formations to accommodate the larger size of the fighter." This replaces my earlier choice to leave the hit area alone.

**Values (mine, scaled from the old ones; all in `src/fighter-shape.ts`).**
- Fighter hit radius 8 → 16 px, for enemy fire and terrain. This makes the ship twice as wide a target, which is the biggest feel change here.
- Movement limits: the centre was held 10 px from every edge; it is now 26 px from the sides, 28 px from the top and 26 px from the bottom, so no part of the outline leaves the playfield.
- Pickup reach 22 → 30 px.
- Drone hit radius 7 → 10 px, and the Defensive catch radius 15 → 20 px.
- Trailing drones follow 12 path samples apart instead of 8, and line up behind the tail when there is no path yet.
- Ahead, Roll, Spread and the delta were already moved out in the previous entry.

**Checks run.** Lint, format, compiler check and build passed; 278 tests, three new for the hit radius, limits and drone radii. The headless game loaded with a clean console.

**Not checked.** I could not steer the fighter in the headless run, so the new limits and the larger hit area were not exercised in the running game, only by tests and reading the code. Nothing on the iPad. Open questions: whether 16 px makes dodging too hard, and whether the reduced reach at the edges (the nose cannon can no longer sit within 26 px of a side) leaves edge enemies awkward to hit.

## 2026-12-15 · Review of what the larger fighter touches: cinematics and sprite scale · PR #46

**Request.** Edward asked for a review of anything else the larger fighter affects, "like the cinematics", before merging.

**Found and fixed.**
- The fighter sprite was drawn at 1.3 times its texture, a multiplier left from the old dart. The new ship therefore showed about 68 px across, not the 52 px picked on the art board, and the rails, pods, nose, hit radius and limits (all placed for 52 px) sat too far in. The multiplier is removed; the sprite now measures 64 × 64 for its 64 px texture.
- The arrival and the valley fly-in drew a 3D model of the old dart, which would have popped into the lambda wing when the sprite took over. `src/arrival.ts` now models the lambda wing with small canted fins and two engines. Its scale is in pixels per design unit, so the arrival ends exactly at the sprite's size. The close-ups keep roughly the on-screen size the old ones had (about 270 px across at the start of the arrival, about 204 px at the peak of the dive).

**Reviewed, no change needed.** Pickup, hit flash and burst use the ship's centre. The formation strip and its pictograms do not depend on the ship's size. The weapons tool already drew the fighter at its designed size.

**Checks run (simulated).** Lint, format, compiler check, build and tools build passed; 278 tests. Headless Chromium at 834 × 1112: captured the arrival early and late, the first frame of play, and four moments of the valley fly-in. The model matched the sprite where they hand over, the strip was hidden during the fly-in, and the console was clean.

**Not checked.** Nothing on the iPad. The boss collapse and debrief were read in code only, not run.

## 2026-12-16 · Keyboard controls and hit area overlay · issues #49, #48

**Request.** Edward asked to start the three open items (keyboard controls, the tune mode debug overlay, the pylon redesign) and went to bed, so the choices below are mine and await his review.

**Keyboard (implementation choice, not yet agreed).** `src/keyboard.ts` holds the key map: arrows or WASD steer in eight directions, Z, J or Space hold the cannon, X or K hold missiles, C or L cycle the formation, P or Escape pause. Keys are read by position (`KeyboardEvent.code`), so other layouts keep the same hand positions. Opposite keys cancel. Held keys are released when the window loses focus. Space and Enter are left to a focused button or link, and nothing is taken from a text field. The status line shows the keys once one has been used and no controller is connected. Touch and controller input are unchanged; the keyboard overrides the stick and the touch pad overrides the keyboard, following the existing order.

**Hit areas (first pass).** A "Show hit areas" switch in the `?tune` panel, off by default and saved with the other tuning. It draws what the collision code tests: fighter hit circle and movement limits, drone circles (the wider catch radius in Defensive), pickup reach, enemy hit boxes, a small gold ring on each enemy shot (shots are tested as points), and standing valley building footprints in white. Not drawn yet: cannon muzzles, missile rails, radar range, labels.

**Checks run (simulated).** Lint, format, compiler check, build and tools build passed; 285 tests. Headless Chromium at 834 × 1112, driven by real key presses: the fighter stopped at x 26 and 334 and y 28 and 454, which is the first time the larger fighter's movement limits were exercised in the running game; opposite keys held the ship still; Z and X fired; C changed the formation; P paused and Escape resumed; Space on the focused Pause button paused without firing; a window blur released a held key. The overlay was captured over open ground and in the valley. No console errors.

**Not checked.** Nothing on the iPad or with a physical keyboard. No screen reader pass on the new switch.

**Next question.** Are these the right keys, and what else should the overlay show?

**Pylon redesign ([#47](https://github.com/funkatron/Shmup/issues/47)).** No game code changed. A private [art board](https://claude.ai/artifact/FAg1vND2WzwFkFemrr7RJU) shows five forms (today's block, spear row, spear and blades, energy gate, crystal ridge), three colour schemes and three motion choices, each beside a destructible tower and the fighter. The area that hits the fighter is the same in every option. Building waits for Edward's picks.

## 2026-12-16 · Pylons become energy gates · issue #47

**Request.** Edward picked from the pylon board: "Pylon board picks: A4 B2 C2" (energy gate, cold white, slow pulse).

**Built.** `src/pylon.ts` holds the gate's rules; `src/valley-view.ts` draws it. Each pylon is now two white emitter spires standing on the street with three arcs strung between them at flight level, with no roof or walls. The arcs brighten and dim once a second between half and full brightness, and hold at full when reduced motion is on. The collision footprint, positions and indestructibility are unchanged, and a translucent violet field with an outline now covers exactly that footprint behind the arcs (added after Copilot noted the gaps between thin arcs looked passable).

**Implementation choices (mine).** Spire height 240 and radius 8, three arcs (a straight core and two zigzags), pulse floor 0.5, colours 0xf4f1ff and 0x8f86c9. The spires came out shorter on screen than on the board's sketch because the valley camera looks almost straight down.

**Checks run (simulated).** Lint, format, compiler check, build and tools build passed; 290 tests. Headless Chromium at 834 × 1112: captured a side gate and a centre gate in the running valley; no console errors. Reduced motion was checked in the unit test only, not in a browser.

**Not checked.** Nothing on the iPad.

**Next question.** Do the gates read as impassable at speed, and are the spires tall enough?

## 2026-12-16 · Gate lightning, spire perspective, reduced motion dropped

**Feedback (Edward, after playing the valley).** "The spires don't move correctly in 3d." "I want the electrical field to look like a dangerous electrical field with complex arcing."

**Decision (Edward).** "I want you to ignore the reduce motion setting. This is a chaotic game with constant movement and complex visuals." Recorded in `AGENTS.md` under the accessibility target. Removed from the game: the gate's steady state, the formation strip's cut, the radar pulse's missing trail, the skipped camera shake when a building falls, and the debrief's untyped report. The design tools in `tools/` still start paused under that setting; they were not part of this request.

**Spires.** Cause: each spire's base was projected as if the gate sat 240 high, so its foot slid across the street far more than the buildings beside it. `valleyCamera` now has `atHeight`, which places any height on the one vertical world line through a point. The base stands on the street under the gate plane (54 high, the old pylon's height), and the tip is on the same line at 110, just above the rooftops (my value; 170 splayed too far because the camera is only about 317 above the street).

**Lightning.** `pylonBolts` strikes three jagged arcs between the emitters by midpoint displacement, each with three short forks, and a new set every 0.07 s. The set is seeded by time and gate, so it is repeatable and each gate differs. Every point stays inside the footprint. The violet field and outline remain, since the whole footprint hits. The slow one second pulse still scales the brightness.

**Checks run (simulated).** Lint, format, compiler check, build and tools build passed; 292 tests. Headless Chromium at 834 × 1112: side and centre gates captured at two moments each with the fighter moved between; no console errors.

**Not checked.** Nothing on the iPad. Motion was judged from stills, not video.

**Next question.** Do the spires now sit right as you sweep, and is the arcing dangerous enough?

## 2026-12-16 · Cannon values from the weapons tool

**Edward's values (weapons tool paste, build 3881d80).** Bolts a second from each barrel 8 (was 4). Gap between the twin nose barrels 9 px (was 14). Wing pod distance 12 px (was 32). Bolt streak 41 px (was 59). Applied as given in `src/cannon-fire.ts`.

**Consequences to judge in play (my notes, not changes).** The cannon's damage per second doubles, and nothing else was rebalanced. The pods now sit under the wings, 12 px from the centre, beside the innermost missile rail at 13 px; the fighter's wingtips are 26 px out. Drone lasers still fire once a second.

**Checks run (simulated).** Lint, format, compiler check, build and tools build passed; 292 tests. Not run in a browser.

**Not checked.** Nothing on the iPad.

**Drone lasers (Edward's weapons tool paste, same day).** Damage to each enemy a beam passes through 2 (was 1). The same value is what a beam does to a valley building, so buildings also fall to drone beams twice as fast.

## 2026-12-16 · Weapon sliders in the Tune panel

Edward asked for every property the design tools can change to be changeable in tune mode. This is the first part: the weapons tool's 33 values.

**Decision.** The slider list, ranges, labels and unit conversions moved from `tools/weapons/tool.ts` into `src/weapon-tuning.ts`, which the tool and the `?tune` panel both read, so the two cannot drift. The panel gets a **Weapons** section with Missiles, Cannon and Drone lasers folded shut. Values are saved under `weapons` in the existing `shmup.tuning` key, clamped on read, and listed in **Copy values**. They apply at once: tune mode writes them onto `missileRules`, `cannonRules` and `droneRules`, which the game reads each frame. Without `?tune` nothing is written, so normal play flies the shipped numbers.

**Not included yet (my assessment).** The enemy behavior tool has about 130 sliders. Most mirror numbers written directly in `src/main.ts`, so the game must first read them from shared rules; that is a larger change and comes next as its own PR. The level timing tool edits marks on the timeline, not slider values; the panel already has its join passes.

**Checks run (simulated).** Lint, format, compiler check, build and tools build passed; 302 tests. In headless Chromium at 834 × 1112 with `?tune=open&loadout=max`: raising the cannon rate slider changed `cannonRules.shotsPerSecond` from 8 to 12 at once, turning off fire-on-lock changed `missileRules.fireOnLock`, both survived a reload, and **Reset to defaults** restored them. No new console errors.

**Not checked.** Nothing on the iPad: slider feel by touch, and whether the long panel is comfortable to scroll.

## 2026-12-16 · One page for all the design tools

Edward asked for the tools in one mini app. `tools/workshop/page.html` is a small page with a button per tool; each tool loads in a frame the first time it is chosen and stays loaded, so sliders and scroll positions survive a visit to another tool. The chosen tool is in the address (`#weapons`, `#enemies`, `#timing`) and remembered on the device. `npm run tools` now also writes `tools/dist/workshop/` (the page plus one file per tool). The separate tool pages are unchanged and still built.

Published as [Surrender workshop](https://claude.ai/artifact/DmsAj7udDcpfvsnWxd5bgt). Edits saved in the three separate published pages do not carry over: each published page has its own storage.

**Checks run (simulated).** Headless Chromium at 834 × 1112 and 390 × 800 against the built files: each tool opened, a weapons slider kept its value after visiting the other two, the choice survived a reload, an unknown address fell back to Weapons, no sideways overflow, no console errors. Not checked: the published page itself on the iPad.

## 2026-12-16 · Stalkers move out of main.ts

Edward agreed to break `src/main.ts` (3,104 lines, nearly all one scene class) into small parts, one enemy kind at a time, with behavior kept exactly as before. Stalkers go first because the enemy tool already had a faithful copy of their path.

**Decision.** `src/stalker.ts` now holds the stalkers' numbers (`stalkerRules`), their path (`stalkerPosition`), their first-shot timing and their fan. `src/main.ts` keeps only the Phaser parts: sprites, the shadow, shots and sound. The enemy behavior tool uses the same module, replacing its own copy in `tools/enemy-behavior/paths.ts`. `src/slider-param.ts` holds the slider type the weapon and enemy sliders now share. The Tune panel gets an **Enemy behavior** section, starting with Stalkers (13 sliders; size and speed stay in their existing groups). Those values apply when the flight restarts, because a wave's size cannot change mid-wave.

**How "as before" was checked.**
- `src/stalker.test.ts` keeps the old in-game formula verbatim and compares it with the new module every 0.05 s over 12 s, for 3 stalkers, 3 waves and 4 speeds.
- A trace script drove the real game's stalker update with fixed 1/60 s steps from a fixed state for 26 s, twice, and printed every stalker's position, size, fade, HP, readiness and cooldown, every shot fired (108), and a hit and a kill. The output before and after the change is identical, line for line.

**Wave pace (Copilot on PR #56).** The game started a new wave every 12 s and reset the stalkers, so a tuned "Time on screen" over about 11 s was cut short. The next wave now waits until the last stalker of a wave has left: 12 s, or longer when the wave is still flying. With the shipped values the last stalker leaves within 12 s at every tunable speed (0.75 to 2), so default play keeps its pace; a test checks this. The enemy tool's preview now restarts on the same timing; its own formula had divided the entry gaps by the speed too, so a fast tuned wave lost its last stalker (Copilot's second finding).

**Checks run (simulated).** Lint, format, compiler check, build and tools build passed; 312 tests. In headless Chromium with `?tune`: setting 5 stalkers and 5 shots, then restarting, gave waves of 5 and fans of 5; Copy values listed both. The built enemy tool shows the stalkers with the same values and reports "As in the game". No console errors.

**Not checked.** Nothing on the iPad.

**Next.** The other enemy kinds, one PR each.

## 2026-12-16 · Strikers move out of main.ts

The second step of breaking up `src/main.ts`, behavior kept exactly as before.

**Decision.** `src/striker.ts` holds the strikers' numbers (`strikerRules`), path (`strikerPosition`, moved from `src/enemy-flight.ts`), lanes, first-shot timing and squadron timing. `src/main.ts` keeps the sprites, banking, shots and sound. The enemy behavior tool uses the same module, replacing its own copy of the path in `tools/enemy-behavior/paths.ts`. The Tune panel's **Enemy behavior** section gains the Striker squadron (14 sliders). As with the stalkers, the next squadron now waits until a tuned squadron has left; with the shipped values that is still 12 s at every tunable speed.

**Tool preview, now matching the game.** The preview's squadrons always left to the right and restarted every 6 s. They now alternate sides starting to the left, and launch every 12 s, as in the game.

**How "as before" was checked.**
- `src/striker.test.ts` keeps the old path formula verbatim and compares it with the new one every 0.02 s, for all 7 lanes and both exit sides.
- A trace drove the real game's striker update with fixed 1/60 s steps for 30 s from two passes with strikers (three launches each), printing every ship's visibility, position, banking, scale, HP and cooldown, all 42 shots, and a hit and a kill. Identical before and after, line for line.

**Checks run (simulated).** Lint, format, compiler check, build and tools build passed; 318 tests. In headless Chromium with `?tune`: 9 ships and 300 px/s shots, then restart, gave squadrons of 9 firing at 300 px/s. No console errors.

**Not checked.** Nothing on the iPad.

## 2026-12-16 · Raider moves out of main.ts

The third step of breaking up `src/main.ts`, behavior kept exactly as before.

**Decision.** `src/raider.ts` holds the raider's numbers (`raiderRules`), its path (`raiderPosition`, moved from `src/enemy-flight.ts`), the 0.65 s it holds fire while dropping in, and its shot angles. `src/main.ts` keeps the sprite, shots and sound; a fan of shots now goes through the same code path as the single shot it fires today. The enemy behavior tool uses the same module, replacing its own copy of the path in `tools/enemy-behavior/paths.ts`. The Tune panel's **Enemy behavior** section gains the Raider (11 sliders), applied on restart.

**Tool preview, now matching the game.** The preview fired as soon as "First shot after" ran out; the game also holds fire for the first 0.65 s. The preview now does the same, which only shows when the first shot is tuned under 0.65 s.

**Slider note.** The game's time between shots is 1/0.75 s (1.333…). The slider moves in 0.01 s steps, so it shows 1.33 s; the exact value is kept until the slider is moved.

**How "as before" was checked.**
- `src/raider.test.ts` keeps the old path formula verbatim and compares it with the new one every 0.01 s on both sides of the screen.
- A trace drove the whole game update with fixed 1/60 s steps for 40 s on `?encounter=port`, with `Math.random` seeded, printing the raider's state, every shot (38), the score, and a hit and a kill. Run twice before the change to confirm it repeats, then once after: identical, line for line.

**Checks run (simulated).** Lint, format, compiler check, build and tools build passed; 322 tests. In headless Chromium with `?tune`: 3 shots with a 30° spread, then restart, gave the raider 3-shot fans at ±15° on the same frames as its single shots before. The built enemy tool shows the raider with the shared sliders. No console errors.

**Not checked.** Nothing on the iPad.

**Next.** The frigate, then the other enemy kinds, one PR each.

## 2026-12-16 · Frigate moves out of main.ts

The fourth step of breaking up `src/main.ts`, behavior kept exactly as before.

**Decision.** `src/frigate.ts` replaces `src/frigate-flight.ts`. It holds the frigate's numbers (`frigateRules`), its path, when it may fire (once its entry ends, as before), the warning flare, the launcher positions and the salvo's headings. `src/main.ts` keeps the sprite, flare drawing, missiles and sound. The enemy behavior tool uses the same module; its last copied path (`frigateXY`) is gone, and with it `tools/enemy-behavior/paths.test.ts`, which only compared those copies with the game. The Tune panel's **Enemy behavior** section gains the Frigate (12 sliders), applied on restart.

**Tool preview, now matching the game.** The preview launched its first salvo as soon as "First salvo after" ran out; the game also waits for the entry to end. A flare tuned to zero still launches the salvo, in the game as in the tool (before, the game would never have fired).

**How "as before" was checked.**
- `src/frigate.test.ts` keeps the old path, launcher and heading formulas verbatim and compares them with the new ones.
- A trace drove the whole game update with fixed 1/60 s steps for 60 s on `?encounter=yard`, with `Math.random` seeded, printing the frigate's state (with every frame of each flare), all 445 enemy shots, the score, and a hit and a kill, across three frigate passes. Run twice before the change to confirm it repeats, then once after: identical, line for line.

**Checks run (simulated).** Lint, format, compiler check, build and tools build passed; 327 tests. In headless Chromium with `?tune`: 6 missiles at 340 px/s, then restart, gave salvos of 6 at 340 px/s every 2 s. The built enemy tool shows the frigate with the shared sliders, patrolling and launching its fan. No console errors.

**Found, not changed.** `fireFrigateMissiles` in `src/main.ts` (two missiles at 155 px/s) is never called. It is left as it is; removing it is a separate decision.

**Not checked.** Nothing on the iPad.

**Next.** The carrier, then the other enemy kinds, one PR each.

## 2026-12-16 · Carrier moves out of main.ts

The fifth step of breaking up `src/main.ts`, behavior kept exactly as before.

**Decision.** `src/carrier.ts` holds the carrier's numbers (`carrierRules`: hit points, crossing speed, height), where it enters and where it is along its crossing. The wave clock that also times the scouts and curtains stays in `src/main.ts`, since it is the pass's clock rather than the carrier's. The enemy behavior tool uses the same module. The Tune panel's **Enemy behavior** section gains the Carrier (3 sliders), applied on restart.

**Hit points now count in the game.** The tool always had a hit-point slider for the carrier, but the game destroyed it on any hit. The game now keeps the carrier's hit points like the other enemies'. It ships with 1, and every weapon deals at least 1 (the damage sliders start at 1), so play is unchanged. A carrier tuned tougher flashes white when hit, like the raider and frigate; that flash texture is now drawn at load (`src/beam.ts`).

**Copilot on PR #62.** Two real problems, both fixed. A carrier slower than 62 px/s could not cross before the next pass restarted it, so it jumped back to the edge; the slider now starts at 62 px/s, enough at the slowest speed (×0.75) and widest size (96 px), and a test checks it. A carrier hit late in a pass started the next pass still white; the wave reset now clears its flash, as the raider's and frigate's do.

**How "as before" was checked.**
- `src/carrier.test.ts` keeps the old crossing formula verbatim and compares it with the new one at five speeds.
- A trace drove the whole game update with fixed 1/60 s steps for 40 s on `?encounter=yard`, with `Math.random` seeded, printing the carrier's position, texture and the pass clock every 10 frames, the chip, the score, and two kills (one with a chip drop). Run twice before the change to confirm it repeats, then after: identical, line for line, with and without the new flash texture.

**Checks run (simulated).** Lint, format, compiler check, build and tools build passed; 331 tests. In headless Chromium with `?tune`: 3 hit points and a height of 200 px, then restart: the carrier crossed at 200 px, survived a hit with a white flash, and was destroyed on the third hit, scoring 500 and dropping its chip. The built enemy tool shows the carrier with the shared sliders. No console errors.

**Not checked.** Nothing on the iPad.

**Next.** The scouts, then the Reapers, Bastion roof guns and Wardens, one PR each.

## 2026-12-16 · Scouts move out of main.ts

The sixth step of breaking up `src/main.ts`, behavior kept exactly as before.

**Decision.** `src/scout.ts` holds the scouts' own rules (`scoutRules`: crossing speed from each side, when the leader fires, its fan and the distance at which it holds fire), how far along its crossing a scout is, where that puts it on a district's path, and the fan's headings. What stays elsewhere: the flights (count, side, start, spacing, altitude) in `scoutFlights` (`src/encounters.ts`) and each district's bend, arcs and depth in `src/meridian.ts`. The enemy behavior tool uses the same module; its copied path (`scoutXY`) is gone, so `tools/enemy-behavior/paths.ts` now holds only two helpers. The Tune panel's **Enemy behavior** section gains Scout flights (7 sliders), applied on restart.

**Fan spread.** The game fans its shots ±0.34 radians, which is 38.96°; the tool showed 39°. The shared value is the game's exact one, and the slider shows 38.96°.

**Known limit, unchanged.** Every pass is 10 s and the last flight enters at 6.45 s, so at the shipped speed its last scout leaves at about 9.98 s. Slower scouts (the existing speed slider already goes to ×0.75, and now the base speeds too) vanish where they are when the next pass starts. This is part of the pacing work in #57.

**How "as before" was checked.**
- `src/scout.test.ts` keeps the old path and fan verbatim and compares them from both sides, at three speeds, three district bends and two altitudes.
- Traces drove the whole game update with fixed 1/60 s steps for 40 s, with `Math.random` seeded, printing every visible scout's position and facing every 6 frames, every enemy shot, the score, two kills, and a fighter move that brings it inside a leader's hold distance. Three districts: the Neon Port (light flights), the Switchyard (full flights) and the Arc Reactor (two arcs). Each repeated identically before the change, and each is identical after it, line for line.

**Checks run (simulated).** Lint, format, compiler check, build and tools build passed; 337 tests. In headless Chromium with `?tune`: 5 shots at 200 px/s, then restart on the Switchyard, gave each of the four leaders one fan of 5 at 200 px/s. The built enemy tool shows the scouts with the shared sliders, crossing and firing. No console errors.

**Not checked.** Nothing on the iPad.

**Next.** The Reapers, the Bastion roof guns and the Wardens, one PR each.

## 2026-12-16 · Reapers move out of main.ts

The seventh step of breaking up `src/main.ts`, behavior kept exactly as before.

**Decision.** `src/reaper.ts` holds the Reapers' numbers (`reaperRules`), their lane drift and strike positions (`reaperDrift` and `reaperAttackX`, moved from `src/encounters.ts`, which keeps their arrival times), and `stepReaper`: one step of the drift, fan, aim, sweep and fold cycle. It moves the Reaper and returns what happened (a fan's headings, the blade's aim or sweep angle) for the caller to fire, draw and test. `src/main.ts` keeps the sprites, the blade's drawing and hit test, sound and the health bar. The enemy behavior tool calls the same step. The Tune panel's **Enemy behavior** section gains the Reapers (17 sliders), applied on restart.

**Tool preview, now matching the game.** The preview attacked as soon as "First attack after" ran out; the game also waits for the 1.5 s drop-in to finish. That only shows when the first attack is tuned under 1.5 s.

**How "as before" was checked.**
- `src/reaper.test.ts` keeps the old drift and the old update (without its drawing) verbatim, and steps both side by side for 40 s in every lane against a moving fighter, with the Reaper losing hit points so its rage grows. Position, state, every fan heading, every aim and every sweep angle match at every frame.
- Traces drove the whole game update with fixed 1/60 s steps for 70 s, with `Math.random` seeded, in the Lower Valley (the lone Reaper) and at Crown Gate (the twins), printing every Reaper's position, hit points, timers, attack state, aim and texture every 5 frames and on every sweep frame, all enemy shots, blade hits taken, and damage up to the cracked hull. Each repeated before the change and is identical after it, line for line.

**Checks run (simulated).** Lint, format, compiler check, build and tools build passed; 343 tests. In headless Chromium with `?tune`: 100 hit points and a blade on every 2nd attack, then restart in the valley, gave a 100-point Reaper alternating fan, blade, fan, blade. The built enemy tool shows the Reaper with the shared sliders. No console errors.

**Size of main.ts.** 3,134 lines before this step, 3,089 after. The enemy steps so far moved each kind's rules and formulas out; the Phaser code that draws and fires them is still in `src/main.ts`. Splitting that (drawing, input, the encounter loop) is the larger remaining step.

**Not checked.** Nothing on the iPad.

**Next.** The Bastion roof guns, then the Wardens.

## 2026-12-16 · Bastion roof guns move out of main.ts

The eighth step of breaking up `src/main.ts`, behavior kept exactly as before.

**Decision.** `src/bastion.ts` holds the roof guns' numbers (`bastionRules`: hit points, guns on a roof, turn rate, first shot, stagger, interval, charge, shots, spread and shot speed), each gun's starting state (`newBastionGun`), its place on the roof (`bastionGunOffset`), its recoil (`bastionRecoil`), and `stepBastionGun`: one step of turning toward the fighter, counting down, charging and firing. It updates the gun and says whether it is charging (to draw the aim line) and, on the frame it fires, the fan's headings. `src/main.ts` keeps the sprites, the drawing, the damage and score, and sound. The enemy behavior tool calls the same step. The Tune panel's **Enemy behavior** section gains the **Roof guns** (10 sliders), applied on restart.

**Tool preview, now matching the game.** The preview's turrets now recoil after each fan, as in the game. A charge time of 0 behaves the same as before: the gun fires on the frame it is ready.

**How "as before" was checked.**
- `src/bastion.test.ts` keeps the old gun update (without its drawing) verbatim and steps both guns side by side for 8 s as the roof scrolls past a moving fighter. Angle, countdown, charge, the charging flag, every fan heading and the recoil match at every frame.
- A trace drove the whole game update with fixed 1/60 s steps for 70 s in the Lower Valley, with `Math.random` seeded, printing every gun's hit points, angle, timers and position every 5 frames, all enemy shots, hits on a gun and a whole roof destroyed for 400 points. It repeated before the change and is identical after it, line for line. No roof guns appear in the other districts.

**Checks run (simulated).** Lint, format, compiler checks for the game and the tool, build and tools build passed; 348 tests. In headless Chromium with `?tune`: one gun per roof and five shots in a fan, then restart in the valley, gave one gun on every roof, firing fans of five. The built enemy tool shows the roof guns with the shared sliders, aiming, charging and firing. No console errors.

**Size of main.ts.** 3,089 lines before this step, 3,078 after.

**Not checked.** Nothing on the iPad.

**Next.** The patrol Warden, then the Super Warden.

## 2026-12-16 · Warden patrol moves out of main.ts

The ninth step of breaking up `src/main.ts`, behavior kept exactly as before.

**Decision.** `src/patrol-warden.ts` holds the patrol's numbers (`patrolRules`), what its remaining hit points mean for its bar, pace and hull (`patrolCondition`, moved from `src/rules.ts` with its tests), its figure of eight (`patrolPosition`), its fan (`patrolFanAngles`) and `stepPatrol`: one step of flying and, once it has dropped in, firing. `src/main.ts` keeps the sprite, health bar, damage, score and sound. The enemy behavior tool calls the same step, and its own fan helper, now unused, is gone. The Tune panel's **Enemy behavior** section gains the **Warden patrol** (11 sliders), applied on restart. Hit points, rage and the cracked hull now follow a tuned hit point total: the hull cracks at 24% of it, as at 24 of 100 today.

**Tool preview, now matching the game.**
- The preview fired as soon as "First fan after" ran out; the game also waits for the 1.5 s drop-in to finish. That only shows when the first fan is tuned under 1.5 s.
- Fans now leave the hull 30% of its drawn height below its middle, as in the game (25.2 px at the game's size), not 20% of its width (24 px).

**How "as before" was checked.**
- `src/patrol-warden.test.ts` keeps the old update and condition verbatim (without the drawing) and steps both side by side for 30 s against a moving fighter while the Warden loses hit points, so its rage grows. Clock, figure-of-eight phase, timer, position, every fan heading and the bar, pace and hull state match at every frame.
- Traces drove the whole game update with fixed 1/60 s steps for 70 s, with `Math.random` seeded, in the Freight Yard and the Reactor, printing the patrol's hit points, clock, phase, timer, position and texture every 5 frames and on every fan, all enemy shots, and a hit of 4 every second until it died for 400 points. Each repeated before the change and is identical after it, line for line.

**Checks run (simulated).** Lint, format, compiler checks for the game and the tool, build and tools build passed; 352 tests. In headless Chromium with `?tune`: 150 hit points and nine shots per fan, then restart in the Freight Yard, gave a 150-point patrol firing fans of nine. The built enemy tool shows the patrol with the shared sliders, flying its figure of eight and firing. No console errors.

**Size of main.ts.** 3,078 lines before this step, 3,066 after.

**Not checked.** Nothing on the iPad.

**Next.** The Super Warden.

## 2026-12-16 · Super Warden moves out of main.ts

The tenth step of breaking up `src/main.ts`, behavior kept as before. With it, every enemy's rules live in their own module.

**Decision.** `src/super-warden.ts` holds the boss's numbers (`superWardenRules`, including its hit points, moved from `src/rules.ts`), its stages and attack order, its sway, its fans and curtains (`superWardenVolley`), and `stepSuperWarden`: one step of swaying, warning of and firing an attack, or aiming and sweeping the beam. It reports what happened (the charge, the warning lines, the shots, the beam's angle and width) for the caller to draw, fire, sound and hit-test. `src/main.ts` keeps the sprite, health bar, damage stages, the beam's drawing and hit test, and sound; the beam's width now comes from the shared rules, so a tuned width also sets its flare. The enemy behavior tool calls the same step, and its own `rad` helper, now unused, is gone. The Tune panel's **Enemy behavior** section gains the **Super Warden** (18 sliders), applied on restart. The stage thresholds keep the game's exact two thirds and one third as defaults, so the sliders open at 66.67% and 33.33%.

**Tool preview, now matching the game.**
- The beam starts at the Warden's core under the hull and flares from the core's width to full width 120 px past the nose, drawn with the game's outline and edges. The preview drew its own shape from 20 px above the fan muzzle.
- Fans and curtains leave the hull 38% of its drawn height below its middle, as in the game, not 20% of its width.
- The gallery's card frames the boss at its position, which the first version of this change stopped recording, so the card showed an unscaled, off-centre crop. The preview records it again (found by Copilot's review of PR #67; checked by rendering the card before and after).

**How "as before" was checked.**
- `src/super-warden.test.ts` keeps the old update verbatim (without its drawing, sound and hit test, which it reports instead) and steps both side by side for 70 s against a moving fighter while the boss loses all 600 hit points, through fans, curtains and beams. Every field of state, the position, stage, charge, beam angle, age and width, warning lines and shots match at every frame. A second test checks the stage at every eighth of a hit point from 0 to 600.
- A trace drove the whole game update with fixed 1/60 s steps for 75 s in boss practice, with `Math.random` seeded, printing the boss's hit points, every field of its state, position, texture, beam hit and hits taken every 5 frames and on every beam frame, all enemy shots, and a hit of 5 every half second through a kill and the practice respawn. It repeated before the change. After it, it is identical except in one place: on the respawn, the old code kept the last fight's attack ("beam") and aim until the first warning set them again; the new boss starts from a fresh state ("fan", 0). Those values are not read before they are set, and with those two columns masked the traces are identical, line for line.

**Checks run (simulated).** Lint, format, compiler checks for the game and the tool, build and tools build passed; 357 tests. In headless Chromium with `?tune`: 1000 hit points, curtains below 100% and the beam below 95%, then restart in boss practice and one hit of 100, gave a 1000-point boss starting its beam at 900. The built enemy tool shows the boss with the shared sliders through fans, curtains, the aiming band and the sweep. No console errors.

**Size of main.ts.** 3,066 lines before this step, 3,026 after. Every enemy's rules and formulas are now in their own module; the Phaser code that draws and fires them is still in `src/main.ts`. Splitting that (drawing, input, the encounter loop) is the next, larger step.

**Not checked.** Nothing on the iPad.

**Next.** Edward's call: split the drawing, input and encounter loop out of `src/main.ts`, or return to the roadmap (#57, #58).

## 2026-12-17 · Steering moves out of main.ts

The first step of splitting `src/main.ts` beyond the enemies (Edward chose this over an iPad check first), behavior kept exactly as before.

**Decision.** `src/steering.ts` holds the flight speed and the pure parts of steering: `eightWay` (the eight-way snap, now shared by the controller's stick and the touch steer pad, which each had their own copy), `padDirection` (the d-pad, or else the stick past its 0.3 dead zone), `touchDirection` (the steer pad's still centre and eight ways), `steerDirection` (keys override the controller, the steer pad overrides keys, and a drag overrides everything while the finger is down, even resting) and `moveShip` (speed, slower for a short drag, kept inside the playfield). `src/main.ts` keeps the event listeners, the demo flight and the wing pods.

**How "as before" was checked.**
- `src/steering.test.ts` keeps the old steering and the old steer-pad reading verbatim and compares them with the new ones over every mix of 250 controller states (each d-pad combination, the stick at 48 angles and five reaches), five key sets, three touch directions, four drags and three starting points, and the steer pad over a 81 × 81 grid of finger positions.
- A trace drove the whole game update with fixed 1/60 s steps and `Math.random` seeded while a fake controller (d-pad, then the stick around the dial), real key events, Playwright's mouse on the touch steer pad and a playfield drag (including a resting finger over a held key) steered the fighter, printing its position every 3 frames. A second trace flew the demo for 40 s. Both repeated before the change and are identical after it, line for line.

**Checks run (simulated).** Lint, format, compiler check and build passed; 363 tests. No console errors.

**Size of main.ts.** 3,026 lines before this step, 3,005 after.

**Not checked.** Nothing on the iPad or with the Lite 2. Steering is the part of the game a controller exercises most, so it is worth a short play before or after merging.

**Next.** The next small piece of `src/main.ts`: candidates are the drawing helpers (radar, locks, pickup, hit areas) and the pointer and keyboard bindings.

## 2026-12-17 · Edward's Tune values become the defaults

| Build | Decision and evidence |
|---|---|
| `3054a3a` | Edward played `?tune` on build 3054a3a and pasted 59 changed values. On his choice, 54 enemy behavior values, the frigate size (72 → 86) and the scout speed (×1 → ×1.5) ship as the new defaults in each enemy's module (`src/scout.ts`, `raider.ts`, `frigate.ts`, `striker.ts`, `stalker.ts`, `reaper.ts`, `bastion.ts`, `patrol-warden.ts`, `super-warden.ts`) and `src/encounters.ts`. These are player impressions from one run, not measurements. Highlights: frigate 14 HP (was 10), stalker 12 HP (was 8), Super Warden 800 HP (was 600) with its beam from 50% health (was 33%); strikers fly 9 to a squadron (was 7); scouts fan 2 shots (was 3); the Reaper uses its blade on every attack (was every 3rd), so it no longer fires fans; roof guns fire single shots at 300 px/s. |
| Not shipped | Reaper sweep 110: at that width the valley twins' hulls overlap by up to 10 px (centres 70 px apart against 80 px hulls). Edward chose to keep sweep 100. "Hit areas shown" and "valley full script joins pass 1" stay playtest switches. |
| Slow frame (note only) | The same run reported the opening fly-in at 41 fps with a 341 ms slowest frame. Logged on Edward's instruction; not investigated. |

**Checks.** The equivalence tests that proved each extraction unchanged now pass the previous values explicitly (`previousRules`), so they still compare against the old verbatim code; tests that pin shipped numbers now pin the new ones. Every new value sits inside its slider range. Simulated only: unit tests, lint, format, TypeScript and the production build. **Not yet played on the iPad with the Lite 2.**

**Next question.** Does the blade-only Reaper and the 800 HP Super Warden feel right on hardware?

## 2026-12-17 · Touch, drag and keyboard input out of main.ts

| Build | Decision and evidence |
|---|---|
| after `57f9850` | Continuing the `src/main.ts` split on Edward's instruction. The touch deck (steer pad and fire buttons), the playfield drag and the keyboard listeners move to `src/player-input.ts` as `PlayerInput`, which records what is held; `src/main.ts` binds it, reads `touch`, `drag`, `keysHeld` and `keyboardUsed` each frame, and keeps the page-control checks (`keyBelongsToPage`), the controls toggle, formation and pause buttons. The listener logic is unchanged; the drag radius is still `width / 10`, which a first draft wrote as `width × 0.1` and the trace caught as a last-digit difference. `src/main.ts` is 2,901 lines (was 3,005). |

**Checks.** Simulated only. A seeded headless Chromium trace at 834 × 1112 drives the fighter with a fake controller, real key events, the steer pad, a real drag on the playfield canvas, the formation and pause keys, a window blur while a key is held and a Ctrl-modified key, printing position, touch, pause, formation and drag every 3 frames: two baseline runs matched each other and the run after the change matched them byte for byte. New unit tests (`src/player-input.test.ts`, 12) fake the page with Node's `EventTarget`; mutating four guards (cleared formation, hidden-page release, secondary button, `preventDefault`) each fails a test. 377 tests, lint, format, TypeScript (plus strict on the new test file) and the production build pass. **Not played on the iPad with the Lite 2**; the touch deck is the part most worth a quick check there.

**Next question.** Next split candidates: the radar and lock drawing (`drawRadar`, `drawLocks`, `lockColor`, `dashedLine`) or the drone beams.

## 2026-12-17 · Radar and lock drawing out of main.ts

| Build | Decision and evidence |
|---|---|
| after `1f0158c` | Next `src/main.ts` split. The radar cone and pulse, the dashed lock line and the lock corner brackets move to `src/lock-overlay.ts` as drawing functions that take a Graphics-shaped `LockInk`; `src/main.ts` still decides what is locked, the lock colours, the drone lock rings and the bracket sizes per enemy. `src/main.ts` is 2,838 lines (was 2,901). |

**Checks.** Simulated only. A seeded headless Chromium run at 834 × 1112 with `?loadout=max` records every call on the lock overlay and each homing missile's tint for 2,400 frames (radar, lock lines and brackets all present): two baseline runs matched, and the run after the change matched them byte for byte; the input trace from the previous split also still matches. That run drew no drone lock rings because drones only take targets in the Free and Defensive formations and it stayed in Ahead; rerunning the opening and the Super Warden in Free and in Defensive (823 to 9,360 rings each) matched the code before the change byte for byte, as did fresh valley and boss runs in Ahead. New unit tests (`src/lock-overlay.test.ts`, 6) record the draw calls. 383 tests, lint, format, TypeScript (plus strict on the new test file) and the production build pass. **Not played on the iPad.**

**Next question.** Next split candidates: drone beams (`fireBeam`, `updateDroneBeams`) or the drone wing (`deployDrone`, `updateDrones`).

## 2026-12-17 · Drone beam flight out of main.ts

| Build | Decision and evidence |
|---|---|
| after `f2eb3f1` | Next `src/main.ts` split. A drone beam's flight (sliding sideways with its drone, travelling forward, where a wall stops it, when it is gone) moves to `src/drone-fire.ts` as `stepBeam`, `beamEnd` and `beamGone`; `src/main.ts` keeps the hit tests against enemies, shots and buildings, and the drawing. The off-screen bounds now come from `src/resolution.ts` (360 × 480 plus a 20 px margin, the same 380 and 500 as before). `src/main.ts` is 2,814 lines (was 2,838). |

**Checks.** Simulated only. A seeded headless Chromium run at 834 × 1112 with `?loadout=max`, the cannon held and drones in a targeting formation records every beam's position, heading, travel and hits each frame, every beam outline drawn, building damage and wall impacts, and the beam stats, over 2,400 frames of the opening (Free), the Lower Valley (Free; 510 building hits) and the Super Warden (Defensive). Two baseline runs matched each other, and the run after the change matched them byte for byte; the lock overlay and input traces from the previous splits also still match. A first draft of the trace fired no beams because it never held the cannon, so it was fixed before the baseline. Six new unit tests in `src/drone-fire.test.ts`. 389 tests, lint, format, TypeScript (plus strict on the test file), the production build and the tools build pass. **Not played on the iPad.**

**Next question.** Next split candidates: the drone wing (`deployDrone`, `damageDrone`, `updateDrones`) or enemy shots (`updateEnemyShots`).

## 2026-12-17 · Drone wing flight out of main.ts

| Build | Decision and evidence |
|---|---|
| after `c2cca68` | Next `src/main.ts` split, merging each slice when green on Edward's instruction. Where each drone flies in each formation (`droneSlot`), how it moves and turns toward that place each frame (`steerDrone`), and when it touches an enemy (`droneTouches`) move to `src/drone-wing.ts`, with the orbit distances and speeds named there. `src/main.ts` keeps target picking, damage and the fighter's path history. Phaser's `Clamp` and `Angle.Wrap` are reproduced in plain arithmetic so the module needs no Phaser. `src/main.ts` is 2,762 lines (was 2,814). |

**Checks.** Simulated only. A seeded headless Chromium run at 834 × 1112 with `?loadout=max` and the cannon held records every drone's position, heading, hit points and contacts each frame, plus beams, building damage and the lock overlay, for 2,400 frames in each of the six formations, in both the opening and the Super Warden (12 runs, drones taking damage and being replaced in 11 of them). Every run matched the code before the change byte for byte. Twelve new unit tests in `src/drone-wing.test.ts`. 401 tests, lint, format, TypeScript (plus strict on the test file), the production build and the tools build pass. **Not played on the iPad.**

**Next question.** Next split candidates: enemy shots (`updateEnemyShots`) or the pickup drawing (`drawPickup`).

## 2026-12-17 · Missile plumes and the pickup chip out of main.ts

| Build | Decision and evidence |
|---|---|
| after `2d07fab` | Next `src/main.ts` split. The fighter's and enemies' missile exhaust (`drawFighterPlume`, `drawEnemyPlume` in `src/missile-plume.ts`) and the weapon pickup chip (`drawPickupChip` in `src/pickup-chip.ts`) become drawing functions that take the clock as an argument, with their colours, sizes and flicker named there. `src/main.ts` keeps a two-line helper that clears a missile's exhaust ink and redraws it. `src/main.ts` is 2,666 lines (was 2,762). PR #73's Copilot review said the drone wing's angle wrap differs from Phaser's at +π; the installed Phaser 3.90.0 uses the same half-open formula, a million random angles and the boundaries matched, and a test now compares against Phaser's own `Angle.Wrap`. |

**Checks.** Simulated only. A seeded headless Chromium run at 834 × 1112 with `?loadout=max`, the cannon held and the clock pinned per frame (the plumes and chip read `time.now`, which made the first baseline unstable) records every call on the enemy missile ink, the pickup ink and every fighter missile's exhaust ink over 6,000 frames of the opening: 19,460 enemy plume segments and all three chip kinds. Two baseline runs matched, and the run after the change matched them byte for byte. Eight new unit tests. 410 tests, lint, format, TypeScript (plus strict on the test files), the production build and the tools build pass. **Not played on the iPad.**

**Next question.** Next split candidates: enemy shot movement (`updateEnemyShots`) or the boss (`updateBoss`).

## 2026-12-17 · Enemy shot flight out of main.ts

| Build | Decision and evidence |
|---|---|
| after `eca88ac` | Next `src/main.ts` split. An enemy shot's straight flight, which drone catches it (wider while the drones guard in Defensive), whether it reaches the fighter, and when it has left the playfield move to `src/enemy-shot.ts`; walls, damage, scoring and drawing stay in `src/main.ts`. The bounds now come from `src/resolution.ts` with a named 9 px margin (the same −9, 369 and 489 as before). `src/main.ts` barely shrinks (2,665 lines, was 2,666): this slice mostly gives those rules their own tests. PR #74's Copilot review found that the pickup chip's kind check used `in`, so a texture key such as `toString` crashed instead of drawing as cannon; a test reproduced it and `Object.hasOwn` fixed it before merge. |

**Checks.** Simulated only. A seeded headless Chromium run at 834 × 1112 with `?loadout=max`, the cannon held and the clock pinned records every enemy shot's position, speed and missile age each frame, shots taken by the fighter, hits, wall impacts, drones and the enemy missile ink, for 4,000 frames in the opening (Ahead and Defensive), the Lower Valley (908 wall impacts, 13 hits taken) and the Super Warden (19 hits taken). Two baseline runs matched, and the run after the change matched them byte for byte. Four new unit tests. 414 tests, lint, format, TypeScript (plus strict on the test file), the production build and the tools build pass. **Not played on the iPad.**

**Next question.** The larger remaining pieces are the enemy updates still in `src/main.ts` (`updateBoss`, `updateReaper`, `updateStalkers`, `updateStrikers`), whose rules are already in their own modules, and the scene's `advance` loop.

## 2026-12-17 · Plan for per-enemy handlers

| Build | Decision and evidence |
|---|---|
| after `3154690` | The split series reached `advance` (437 lines) and `damageEnemy` (194 lines), which mix every enemy's state with scoring, sound and effects. Edward chose to plan a redesign before any code moves: [agents/enemy-handlers-plan.md](enemy-handlers-plan.md) proposes one handler module per enemy kind, a shared `FlightContext`, and about 20 small behaviour-identical PRs, starting by committing the seeded trace harness. Also carries the comment reword Copilot asked for on PR #75 (`flyShot`). |

**Checks.** Documentation and one comment only; lint, format, tests and the build were run.

**Review.** Edward approved the plan: commit the trace harness, and move the Super Warden's defeat sequence as one piece. Step 0 lands in the same PR: `npm run trace` ([tools/trace/trace.mjs](../tools/trace/trace.mjs)) records nine seeded traces (input with controller, keys, touch and drag; the demo; the lock overlay without firing; and the opening, Lower Valley and Super Warden in Ahead and Free with the cannon held), adding the score and every visible object on the display list to what the split series logged. Hidden objects are skipped because the hidden fold layer keeps the wall-clock scroll from before the trace stops Phaser's loop. Three recordings on one commit were identical with no page errors (about 25 s each); adding one point to every score changed seven of the nine. The input trace matches the one recorded for PR #70.

**Next question.** Step 1 of the plan: the `FlightContext` type in `src/flight-context.ts`.

## 2026-12-17 · Handler plan step 1: the flight context

| Build | Decision and evidence |
|---|---|
| after `e2b07f5` | Step 1 of [the handler plan](enemy-handlers-plan.md). `src/flight-context.ts` holds `FlightContext`, the services every enemy handler will share, and the `TerrainContact` type that was local to `src/main.ts`. `FlightScene` implements it, so its eight members (`ship`, `mirrored`, `moveEnemy`, `invalidateTarget`, `flashHull`, `addScore`, `recordKill`, `explode`) are public now. The plan's `fireShot` and `cue` wait for the first frame step that needs them. Also tightens the README's description of what the trace recordings log, as Copilot's last review of PR #76 noted. |

**Checks.** Simulated only. `npm run trace` before and after: all nine recordings identical. No runtime code changed, so no new unit tests; the TypeScript check is the test (the scene would not compile if a member's type drifted from the context). Lint, format, TypeScript (plus strict on the new file), 414 tests and the production build pass. **Not played on the iPad.**

**Next question.** Step 2 starts with the striker's hit.

## 2026-12-17 · Handler plan step 2: the striker's hit

| Build | Decision and evidence |
|---|---|
| after `136f4d6` | First hit moved under [the handler plan](enemy-handlers-plan.md). `src/enemy-handler.ts` defines `EnemyHandler` (`owns`, `hit`); `src/handlers/striker-handler.ts` owns the striker squadron (the scene's `strikers` array moved into it) and applies a hit: flash while it holds, then hide, 100 points (`strikerKillScore`), drop locks and explode as a striker. `damageEnemy` asks the handler at the striker branch's old place, and `enemyKind` uses `owns`. The trace harness now logs kills by class every tenth frame, which showed that none of the nine recordings downed a striker (they join 50 s into the route); it gained the Shipyard and Reactor encounters in Ahead and Free, thirteen recordings in all, about 35 s for all. |

**Checks.** Simulated only. `npm run trace` before and after: all thirteen recordings identical, with 28 to 35 strikers downed in each Shipyard and Reactor recording. Four new unit tests use a recording `FlightContext` (survive and flash, kill, ignore a foreign sprite, ownership). Lint, format, TypeScript (plus strict on the new files), 418 tests and the production build pass. **Not played on the iPad.**

**Next question.** The stalker's hit, which also ignores hits until the stalker is ready.

## 2026-12-17 · Handler plan step 2: the stalker's hit, and steadier traces

| Build | Decision and evidence |
|---|---|
| after `79d2a2e` | `src/handlers/stalker-handler.ts` owns the stalker wave (the scene's `stalkers` array) and its hit: no effect until the stalker's approach is over (`ready`), then flash, or hide, 250 points (`stalkerKillScore`), drop locks and explode as a stalker. `damageEnemy` asks it at the stalker branch's old place; `enemyKind` uses `owns`. |
| trace harness | The first before/after run showed the Reactor (Free) recording differing at line 4, before any traced frame. Re-recorded alone, it matched on both sides three times out of three, so the cause was the harness: the game ran however many real frames fit between creating the scene and the trace stopping Phaser's loop, which varies with machine load. The page now passes Phaser a `postBoot` callback that wraps `game.step`: fixed 1/60 s frames until the fighter exists, then no more. |

**Checks.** Simulated only. After the harness fix, five full recordings agreed, two of them made at the same time (eight traces in parallel), and all thirteen recordings were identical before and after the stalker change, with 3 to 10 stalkers downed in each valley and Reactor recording. Five new unit tests (ownership, hits ignored while approaching, survive and flash, kill, foreign sprite). Lint, format, TypeScript (plus strict on the new files), 423 tests and the production build pass. **Not played on the iPad.**

**Next question.** The scout's hit, the first that kills in one shot.

## 2026-12-17 · Handler plan step 2: the scout's hit

| Build | Decision and evidence |
|---|---|
| after `d15660b` | `src/handlers/scout-handler.ts` owns every scout flight set (the scene's `scouts` array) and its hit: any hit marks the scout down until the next wave, hides it, scores 100 (`scoutKillScore`), drops its locks and explodes as a scout. It is its own handler rather than part of the planned route handler, since the scouts are an array of sprites like the strikers; the plan's module table now says so. `damageEnemy` asks it at the scout branch's old place. |

**Checks.** Simulated only. All thirteen recordings identical before and after, with 9 to 80 scouts downed per flight recording. Three new unit tests (ownership, one-hit kill, foreign sprite). Lint, format, TypeScript (plus strict on the new files), 426 tests and the production build pass. **Not played on the iPad.**

**Next question.** The Reaper's hit, the first with a cracked hull stage.

## 2026-12-17 · Handler plan step 2: the Reaper's hit

| Build | Decision and evidence |
|---|---|
| after `d7a814e` | `src/handlers/reaper-handler.ts` owns the route's Reapers (the scene's `reapers` array and the `Reaper` type) and the hit: flash the whole hull, or the cracked hull once hit points are at or below `reaperCrackedShare` of the total; at zero hide, 750 points (`reaperKillScore`), drop locks and explode as a Reaper. The scene's `reaperOf` lookup is gone; its hit-area checks use `owns`. |

**Checks.** Simulated only. All thirteen recordings identical before and after; each valley and Reactor recording downs one Reaper and records the cracked hull. Five new unit tests (ownership, whole and cracked flash at the boundary, kill, foreign sprite). Lint, format, TypeScript (plus strict on the new files), 431 tests and the production build pass. **Not played on the iPad.**

**Next question.** The Bastion gun's hit, which scores only when an installation's last gun falls.

## 2026-12-17 · Handler plan step 2: the Bastion gun's hit

| Build | Decision and evidence |
|---|---|
| after `25486aa` | `src/handlers/bastion-handler.ts` owns the valley's Bastion installations (the scene's `bastions` map, keyed by roof entry, with `RoofGun` and `Bastion` types) and a gun's hit: damage with no flash; at zero hide it, drop its locks and blast; when the installation's last gun falls, 400 points (`bastionKillScore`) and a kill record. `FlightContext` gained `blast(x, y, kind)`, the phosphor blast alone, which the scene implements with `phosphorBlast`. `isBastionGun` stays in the scene unchanged (it decides by elimination, which `owns` would not reproduce for a gun whose roof has scrolled away). |

**Checks.** Simulated only. All thirteen recordings identical before and after; the Lower Valley (Free) recording silences one installation. Five new unit tests (ownership across installations, silent damage, a gun falling while its partner stands, the last gun scoring, foreign sprite). Lint, format, TypeScript (plus strict on every handler test), 436 tests and the production build pass. **Not played on the iPad.**

**Next question.** The Warden patrol's hit.

## 2026-12-17 · Handler plan step 2: the Warden patrol's hit

| Build | Decision and evidence |
|---|---|
| after `4ce30e0` | `src/handlers/patrol-handler.ts` owns the Warden patrol's sprite and hit points (the scene's `patrol` and `patrolHp`) and its hit: flash the whole or cracked hull by `patrolCondition`; at zero count a Warden, 400 points (`patrolKillScore`), hide, drop locks and explode as the patrol. `FlightContext` gained `countWarden()` for the debrief's Warden count. `patrolState` stays in the scene until the patrol's frame step moves. |
| trace harness | The traces now log the Warden count beside kills by class. One parallel run of the Super Warden recording listed the same objects in a different order: Phaser sorts the display list by depth only when it renders, and whether a render ran before the trace froze the loop varies. Each frame's object lines are now sorted before logging. |

**Checks.** Simulated only. Five full recordings agreed (two pairs made at the same time plus one alone, before and after the change), and all thirteen were identical before and after; the Shipyard and Reactor recordings each down the patrol, and the Warden counts match. Four new unit tests (ownership, whole and cracked flash, kill with the Warden count, foreign sprite). Lint, format, TypeScript (plus strict on every handler test), 440 tests and the production build pass. **Not played on the iPad.**

**Next question.** The frigate's hit, which only has hit points during its encounter.

## 2026-12-17 · Handler plan step 2: the frigate's hit

| Build | Decision and evidence |
|---|---|
| after `af4fc24` | `src/handlers/frigate-handler.ts` owns the frigate's sprite, hit points, encounter flag and salvo ignition timer (the scene's `frigate`, `frigateHp`, `frigateEncounter`, `frigateIgnition`): the four pieces of state its hit touches. During its encounter a hit flashes it until its hit points run out; downing it then also cancels an igniting salvo. A hit at any other time downs it outright. Either way: 400 points (`frigateKillScore`), hide, drop locks, explode as the frigate. Its age, cooldown, aim and mirror stay in the scene until the frame step. |

**Checks.** Simulated only. All thirteen recordings identical before and after; each Shipyard and Reactor recording downs two frigates. Five new unit tests (ownership, flash keeping an igniting salvo, kill cancelling it, the outright kill outside the encounter, foreign sprite). Lint, format, TypeScript (plus strict on the new test), 445 tests and the production build pass. **Not played on the iPad.**

**Next question.** The raider's hit.

## 2026-12-17 · Handler plan step 2: the raider's hit

| Build | Decision and evidence |
|---|---|
| after `a343ee9` | `src/handlers/raider-handler.ts` owns the raider's sprite and hit points (the scene's `target` and `raiderHp`) and its hit: flash while it holds; at zero 200 points (`raiderKillScore`), hide, drop locks, explode as the raider. Its age, cooldown and shots stay in the scene until its frame step. The plan's module table now notes that the scout, frigate and raider hits have their own handlers. |

**Checks.** Simulated only. All thirteen recordings identical before and after; the opening recordings down three raiders and the Shipyard and Reactor recordings six. Four new unit tests (ownership, flash, kill clamped at zero, foreign sprite). Lint, format, TypeScript (plus strict on the new test), 449 tests and the production build pass. **Not played on the iPad.**

**Next question.** The carrier's hit, which drops the next power-up chip.

## 2026-12-17 · Handler plan step 2: the carrier's hit

| Build | Decision and evidence |
|---|---|
| after `77d819e` | `src/handlers/carrier-handler.ts` owns the carrier's sprite and hit points (the scene's `carrier` and `carrierHp`) and its hit: flash while it holds; at zero 500 points (`carrierKillScore`), hide, drop locks, explode as the carrier, then drop a chip where it fell. The chip, its drift and the drop order belong to the pickups and stay in the scene, behind a new `FlightContext.dropChip(x, y)`. |

**Checks.** Simulated only. All thirteen recordings identical before and after, chips included; the opening recordings down one carrier and the Shipyard and Reactor recordings four. Four new unit tests (ownership, flash without a drop, kill with the drop where it fell, foreign sprite). Lint, format, TypeScript (plus strict on the new test), 453 tests and the production build pass. **Not played on the iPad.**

**Next question.** The Super Warden's hit and defeat sequence, moved as one piece.

## 2026-12-17 · Handler plan step 2: the Super Warden's hit and defeat

| Build | Decision and evidence |
|---|---|
| after `6e17a00` | `src/handlers/boss-handler.ts` owns the Super Warden's sprite, hit points, meter and beam ink (the scene's `boss`, `bossHp`, `bossMeter`, `bossBeam`) and its whole hit, defeat sequence included, as Edward decided. Each quarter of hit points lost shows the next damaged hull with its cue and a growl. At zero: 10000 points (`bossKillScore`), count a Warden, hide, clear the meter and beam, explode, two bursts, clear the field, and after 5.22 s restart the demo or type out the debrief. The debrief's report is now a pure `debriefReport(stats)`, and its text sits together in the module for later localization. The scene-wide services only the Super Warden needs (`cue`, `burst`, `clearField`, `after`, and reading `demo`, `score`, `stats`) are on `BossContext`, which extends `FlightContext`. `Cue` is now exported from `src/impact.ts`. |

**Checks.** Simulated only. All thirteen recordings identical before and after; both Super Warden recordings down it. The recordings do not reach the debrief, so a separate headless check downed the Super Warden in the boss encounter and read the page: the stage line, score and report were identical before and after, with no page errors. A second headless check downed it in demo mode: the page restarted about 8 s later in both versions, with no page errors. Nine new unit tests (ownership, whole-hull flash, cracking with its cue, no repeat cue from a flash texture, the defeat sequence in order, foreign sprite, the demo restart and the typed debrief once the delay has passed, the debrief report). Lint, format, TypeScript (plus strict on the new test), 462 tests and the production build pass. **Not played on the iPad.**

**Next question.** Step 2 is complete. Step 3 starts with the strikers' frame step and the first `reset`.

## 2026-12-17 · Handler plan step 3: the strikers' frame step

| Build | Decision and evidence |
|---|---|
| after `1b6825d` | `StrikerHandler` now owns the squadron's launch clock and sweep direction (the scene's `strikerAge` and `strikerMirror`) and its frame step: `reset(makeSprite)` replaces the squadron's setup in `create`, and `step(seconds, { untilBoss, squadron }, context)` replaces `updateStrikers` at the same point in `advance`. The tuned striker speed and width come in through the constructor. The roster is still read only when a wave launches. `FlightContext` gains `clearFlash`, `enemyShot` and `playIncoming`, which the other frame steps will share. The test fake sprite gains the setters the frame steps use. |

**Checks.** Simulated only. All thirteen recordings identical before and after; the Shipyard and Reactor recordings down 28 to 35 strikers each, with their shots. Seven new unit tests (reset, nothing before the delay, the launch with its sweep, flash clearing and tuned width, a roster without strikers, the relaunch, aimed fire with its sound, hiding for the Super Warden). Lint, format, TypeScript (plus strict on every handler test), 469 tests and the production build pass. **Not played on the iPad.**

**Next question.** The stalkers' frame step.

## 2026-12-17 · Handler plan step 3: the stalkers' frame step

| Build | Decision and evidence |
|---|---|
| after `1f22b1e` | `StalkerHandler` now owns the wave clock and wave count (the scene's `stalkerAge` and `stalkerWave`) and its frame step: `reset(makeSprite)` replaces the wave's setup in `create`, and `step(seconds, { elapsed, untilBoss, wave }, context)` replaces `updateStalkers` at the same point in `advance`. The tuned stalker speed and width come in through the constructor; the stand-down time, fade and shadow numbers are named constants. `FlightContext` gains `addActor`, `removeActors` and `groundShadow`; the scene draws the shadow with the same calls on the stage ink as before. The practice respawn still hides the stalkers from the scene, which only reads them. |

**Checks.** Simulated only. All thirteen recordings identical before and after; the Lower Valley and Reactor recordings down 3 to 10 stalkers each. Seven new unit tests (reset, standing down before the valley and before the Super Warden, the first wave, a wave the roster leaves out, climbing with a shadow before becoming a target, the fan of rounds with one sound). Lint, format, TypeScript (plus strict on every handler test), 476 tests and the production build pass. **Not played on the iPad.**

**Next question.** The Reapers' frame step.

## 2026-12-17 · Handler plan step 3: the Reapers' frame step

| Build | Decision and evidence |
|---|---|
| after `a4ab45c` | `ReaperHandler` now owns the Reapers' frame step: `reset(arrivals, makeSprite)` replaces their setup in `create`, and `step(seconds, { elapsed, untilBoss }, context)` replaces the per-Reaper `updateReaper` loop at the same point in `advance`. The blade's glow layers, reach and delta and the Reaper's hit area (`reaperHit`, which the scene's hit areas still read) move beside it; the warning cone, health bar, arrival cut-off and tip reach are named. `cue` moves from `BossContext` up to `FlightContext`, which also gains a read-only `stageInk` and `fighterStruck()` (count the hit, burst, cue). |
| trace harness | The flight traces never logged the stage ink: it exists before the trace starts wrapping new graphics. So the stalker PR's shadows and this PR's blade, cone and health bar had not been compared. The traces now wrap the stage ink too, and every ink logs every Graphics drawing method the game calls (Copilot found `fillTriangle` and `fillCircle` missing; `strokeRect`, the ellipses, triangles and path calls were missing too). Recorded with the new harness: before the stalker PR (`1f22b1e`), main (`a4ab45c`) and this change are all identical, about 11,700 stage-ink lines in each Lower Valley trace. |

**Checks.** Simulated only. All thirteen recordings identical across the three builds above; the Lower Valley and Reactor recordings each down a Reaper. Five new unit tests (reset, arrival on time with a growl and health bar, one growl for the twins, no arrival just before the Super Warden, a cone before each blade strike and at most one strike per sweep). The test context now records stage-ink drawing. Lint, format, TypeScript (plus strict on every handler test), 481 tests and the production build pass. **Not played on the iPad.**

**Next question.** The Warden patrol's frame step.

## 2026-12-17 · Handler plan step 3: the Warden patrol's frame step

| Build | Decision and evidence |
|---|---|
| after `98d0b78` | `PatrolHandler` now owns the patrol's flight state (the scene's `patrolState`) and its frame step: `reset()` where `create` cleared its hit points, `arrive(context)` for its entry (full strength, fresh state, unflashed, from the top centre, with a growl), and `step(seconds, context)` in place of `updatePatrol`. The route still decides when it arrives, so the scene calls `arrive` from the route block. The entry point and health bar are named. The test fake sprite gains `displayHeight`. |

**Checks.** Simulated only. All thirteen recordings identical before and after, stage ink included; the Shipyard and Reactor recordings each down the patrol. Five new unit tests (reset, arrival, nothing while it is not out, the health bar scaled by its health, a fan's sound before its rounds). Lint, format, TypeScript (plus strict on every handler test), 486 tests and the production build pass. **Not played on the iPad.**

**Next question.** The Bastions' frame step.

## 2026-12-17 · Handler plan step 3: the Bastions' frame step

| Build | Decision and evidence |
|---|---|
| after `0429016` | `BastionHandler` now owns the Bastions' frame step: `reset()` where `create` cleared the installations, and `step(seconds, { roofs, roster, makeGun }, context)` in place of `updateBastions` at the same point in `advance`. The scene keeps choosing the roofs (standing side towers on screen, which needs the valley and the buildings) in a new `bastionRoofs()`; the handler removes guns from roofs that have gone, arms new roofs when the roster includes Bastions, then aims, fires and draws each installation. The aim line, mount drop and health bar are named. The test fake sprite gains `destroy()`. |

**Checks.** Simulated only. All thirteen recordings identical before and after, stage ink included; the Lower Valley free-flight recording silences an installation. Seven new unit tests (arming with targets below the roof, no guns without the roster, an armed roof kept without asking again, a gone roof's guns removed and destroyed, a fan with one sound, a fallen gun neither shown nor fired, reset). Lint, format, TypeScript (plus strict on every handler test), 493 tests and the production build pass. **Not played on the iPad.**

**Next question.** The route block's frame step (raider, carrier and frigate timing and the frigate salvo).

## 2026-12-17 · Handler plan step 3: the frigate's frame step

| Build | Decision and evidence |
|---|---|
| after `046113a` | The route block holds four enemies' steps, so it moves one enemy per PR, frigate first. `FrigateHandler` now owns the frigate's clocks (the scene's `frigateAge`, `frigateCooldown`, `frigateAim`, `frigateMirror`) and its frame step: `reset()` in `create`, and `step(seconds, { arrives, mirrored, contact }, context)` in place of the frigate's part of the route block and `updateFrigateSalvo`. The route still decides the arrival beat. The end-of-flight check now runs just after the patrol's arrival instead of just before; they touch different sprites. `FlightContext` gains `enemyMissile(x, y, vx, vy, rotation)`. The launch flame's size and colours are named. The tuned frigate speed comes in through the constructor. |

**Checks.** Simulated only. All thirteen recordings identical before and after, stage ink included; the Switchyard and Reactor recordings each down two frigates, and the Switchyard free-flight recording draws the launch flames about 12,600 times. Seven new unit tests (nothing between encounters, arrival on the beat from the wave's side, the beat ignored while one flies, leaving when its time runs out, ignition with flames then a missile from each launcher after one sound, a hidden frigate cancelling its salvo, reset). Lint, format, TypeScript (plus strict on every handler test), 500 tests and the production build pass. **Not played on the iPad.**

**Next question.** The raider's frame step.

## 2026-12-17 · Handler plan step 3: the raider's frame step

| Build | Decision and evidence |
|---|---|
| after `8b97174` | `RaiderHandler` now owns the raider's clocks (the scene's `raiderAge`, `raiderCooldown`, `raiderMirror`). `reset()` replaces their setup in `create`; `step(seconds, { roster, mirrored, contact }, context)` relaunches and flies it where the route block moved it; `fire(seconds, active, context)` replaces the firing after the enemy rounds move. The relaunch now runs with the move, after the patrol's arrival and the frigate's step rather than before; none reads the others' state. The tuned raider speed comes in through the constructor. `retreatOrigins` stays in the scene, since every enemy uses it. |

**Checks.** Simulated only. All thirteen recordings identical before and after, stage ink included; the Neon Port, Switchyard and Reactor recordings down 3 to 6 raiders each. Seven new unit tests (flying the pass, relaunching fresh on the wave's side, relaunching hidden without the roster, holding fire through its entry then one sound and a fan, the interval between fans, no fire while hidden or stood down, reset). Lint, format, TypeScript (plus strict on every handler test), 507 tests and the production build pass. **Not played on the iPad.**

**Next question.** The carrier, scouts and curtain gates: the rest of the route block.

## 2026-12-17 · Handler plan step 3: the scouts' frame step

| Build | Decision and evidence |
|---|---|
| after `1364f0e` | `ScoutHandler` now owns the scouts' frame step: `step({ newWave, waveTime, lastWaveTime, roster, mirrored, course, contact }, context)` replaces the scouts' loop at the end of the route block. A new wave's untargeting and un-downing of the scouts moves into it, from the top of the block; nothing in between reads either. The wave clock and the mirroring stay in the scene, since the carrier and curtain gates share them. Mirroring uses the shared `playfieldWidth` from `src/resolution.ts` (Copilot noted a local copy). The tuned scout speed comes in through the constructor. The test fake sprite gains `setFlipX`. |

**Checks.** Simulated only. All thirteen recordings identical before and after, stage ink included; every flight recording but the Super Warden's downs 17 to 80 scouts. Eight new unit tests (a new wave, flying only the rostered set once entered, another set kept hidden, a mirrored course, leaving the screen, a terrain strike keeping a scout down, the leader's single fan with one sound, holding the fan when the fighter is close). Lint, format, TypeScript (plus strict on every handler test), 515 tests and the production build pass. **Not played on the iPad.**

**Next question.** The carrier and the curtain gates: the last of the route block.

## 2026-12-17 · Handler plan step 3: the carrier and the curtain gates

| Build | Decision and evidence |
|---|---|
| after `536572d` | The last of the route block. `CarrierHandler` gains `reset()` and `step({ newWave, waveTime, roster, mirrored, contact }, context)`: a new wave's restart moves from the top of the block into its step, beside its move. The new `src/handlers/route-handler.ts` holds `stepCurtainGates({ gate, beats, waveTime, lastWaveTime }, context)`, using `enemyMissile` from the frigate PR, and the enemy missile speed scale (the dead `fireFrigateMissiles` still reads it). Its lanes, warning time, chevron shape and launch height are named. A redundant `untilBoss > 3` test inside the block is gone. The wave clock, mirroring and the patrol's arrival beat stay in the scene. The tuned carrier speed and width come in through the constructor. |

**Checks.** Simulated only. All thirteen recordings identical before and after, stage ink included; the Switchyard and Reactor recordings draw the curtain chevrons 204 and 612 times and down four carriers, and the Neon Port one. Ten new unit tests (the carrier's crossing, mirrored crossing, fresh restart, hidden restart without the roster and reset; the curtain's silence without a gate and well before its beat, its chevrons over the closed lanes, one volley with one sound, and the gap stepping and wrapping). Lint, format, TypeScript (plus strict on every handler test), 525 tests and the production build pass. **Not played on the iPad.**

**Next question.** The Super Warden's frame step, the last of step 3.

## 2026-12-17 · Handler plan step 3: the Super Warden's frame step

| Build | Decision and evidence |
|---|---|
| after `b0dd16b` | The last frame step. `BossHandler` now owns the Super Warden's flight state (the scene's `bossState`) and `beamHit`, with `reset()` in `create` and `step(seconds, context)` in place of `updateBoss`. Its width (exported for the scene's hit area), beam geometry, meter, charge band and ring, beam layers, strike margin and volley guides are named beside it. `BossContext` gains `clearSky()`: the scene hides every other enemy, drops their locks and ends their retreats when it arrives. The beam's strike uses `fighterStruck()`, and its shots `enemyShot` and `playIncoming`. `hullScale` moves from the scene to `src/hull-art.ts`, next to `hullFit`, so the handler can scale its own hull. |
| trace harness | The boss's meter and beam inks are made in `create`, before the trace logs new graphics, so its drawing had never been compared, as with the stage ink before. The flight traces now log both. |

**Checks.** Simulated only. All thirteen recordings identical before and after with the new harness; each Super Warden recording downs it twice and logs about 4,800 meter rectangles, 2,300 beam fills and 13,000 volley guide lines. Seven new unit tests (arrival with a growl and a cleared sky, no second arrival, the meter's share and last-stage colour, the opening fan after its charge with one sound, one strike per beam, a fighter clear of the beam spared, reset). Lint, format, TypeScript (plus strict on every handler test), 532 tests and the production build pass. **Not played on the iPad.** Other inks made in `create` (the dive, valley, enemy art, formation and hit-area inks) are still not logged; they belong to no enemy handler, so this plan does not need them.

**Next question.** Step 4: `damageEnemy` as a lookup over the handlers, and `advance` read as the frame order.

## 2026-12-17 · Handler plan step 4: hits through one lookup

| Build | Decision and evidence |
|---|---|
| after `b74362f` | `damageEnemy` now counts the hit and asks `hitOrder`, the ten handlers in the plan's fixed order (Reaper, Bastion guns, stalkers, strikers, scouts, Super Warden, carrier, patrol, frigate, raider), which owns the actor. `EnemyHandler` takes its hit's context as a type parameter, so the lookup is typed by `BossContext` and the Super Warden's needs are checked rather than assumed. `reset` and `step` stay per handler, since their inputs and frame positions differ; the plan's handler shape now says so. `advance` marks its four enemy stages with a comment each. |

**Checks.** Simulated only. All thirteen recordings identical before and after; between them every enemy kind is downed through the lookup. No unit test was added: the change is the scene's dispatch, which needs the scene, and the recordings cover every branch. Lint, format, TypeScript (plus strict on every handler test), 532 tests and the production build pass. **Not played on the iPad.**

**Not done.** The plan's done-when for step 4 also asks for no enemy-specific branches in `main.ts`. `enemyKind`, `halfWidth`, `halfHeight` and `isBastionGun` (hit areas and the lock overlay), the Super Warden's lock colour and `clearSky` still branch on enemy kinds. The plan proposes a step 5 for them, which widens the handler type.

**Next question.** Edward: take step 5 (each handler reports its actors' kind and hit area), or stop the split here?

## 2026-12-17 · Handler plan step 5: hit areas from the handlers

| Build | Decision and evidence |
|---|---|
| after `86e57d5` | Edward approved step 5. `EnemyHandler` gains `hitArea(actor)`, returning a half width and half height, and the scene's `halfWidth` and `halfHeight` ask the handler that owns the actor through `hitOrder`. An actor no handler owns throws rather than falling back to a default box. The flying kinds size their areas from their tuned width, so the scout, frigate and raider handlers now take it through the constructor as the others did; the Super Warden and patrol use their Warden hulls (the patrol's width moves beside its handler); the Reaper and roof guns keep their fixed boxes. `enemyKind` and `isBastionGun` leave the scene. |

**Checks.** Simulated only. All thirteen recordings identical before and after; between them every enemy kind is downed. Three new unit tests (each flying kind's area matches its tuned width, a wider width gives a wider area, and the Wardens, Reaper and roof guns report their own boxes). Lint, format, TypeScript (plus strict on every handler test), 535 tests and the production build pass. **Not played on the iPad.**

**Next question.** The lock overlay's bracket sizes and the Super Warden's lock colour, the second piece of step 5.

## 2026-12-17 · Handler plan step 5: lock brackets from the handlers

| Build | Decision and evidence |
|---|---|
| after `8dba0f2` | The lock overlay sized its brackets by asking whether the target was the Super Warden (150 wide, its full height) or the patrol (60 wide), else the hit area plus 4 and at least 11 high. Those numbers are now half each Warden's width, in its handler's optional `lockBrackets`, and the standard rule is `standardLockBrackets` beside the handler type, its margins named. The scene asks the owner through `hitOrder`, as it does for hit areas. The plan named a Super Warden lock colour too, but there is none: colours are handed out per target. This ends step 5. |

**Checks.** Simulated only. All thirteen recordings identical before and after. To show they cover the Wardens' brackets, widening each by a pixel changed both Super Warden recordings and the Switchyard and Reactor ones; the change was then undone. Four new unit tests (standard brackets around the hit area and sprite height, their shortest height, the Super Warden's hull and the patrol's width). Lint, format, TypeScript (plus strict on every handler test), 539 tests and the production build pass. **Not played on the iPad.**

**Next question.** Edward: the handler plan is complete. Next, the deferred items (the dead `fireFrigateMissiles`, test files outside the project type check, the build's chunk-size warning), or back to play feel?

## 2026-12-18 · Remove two unused scene methods

| Build | Decision and evidence |
|---|---|
| after `9e812d9` | Edward chose to clear the deferred items, one small PR each. First, dead code in `main.ts`: `fireFrigateMissiles`, unused since the frigate's salvo moved to `FrigateHandler` in #93, and `frontTarget`, unused since crosshair locking returned in `ce6692e`. The compiler's unused-member check (`--noUnusedLocals`) found the second; it finds nothing else in the scene. `missileSpeedScale` now serves only the curtain gates, and its comment says so. |

**Checks.** Simulated only. Lint, format, TypeScript, 539 tests and the production build pass. No test or trace was added: nothing referenced either method, which the compiler confirms, so behaviour cannot change. **Not played on the iPad** (nothing to feel).

**Next question.** The next deferred item: bring the handler test files under the project's type check, so a test that no longer matches its handler fails in CI.

## 2026-12-18 · Type-check every source and test file in CI

| Build | Decision and evidence |
|---|---|
| after `f98642b` | CI type-checked only what `src/main.ts` and `src/timeline-page.ts` import, without `strict`, so the test files were never checked and a test that drifted from its handler passed CI as long as Vitest ran it. The repository's `tsconfig.json` is already strict over all of `src`, tests included, and reports no errors. A new `npm run typecheck` runs it, CI uses it in place of the narrow command, and AGENTS.md lists it. The per-file strict checks on handler tests are no longer needed. |

**Checks.** Simulated only. `npm run typecheck` passes. A wrong type added to a handler test fails it, while the old command passed; the change was then undone. Lint, format, 539 tests and the production build pass. **Not played on the iPad** (nothing to feel).

**Next question.** The last deferred item: the build's chunk-size warning.

## 2026-12-18 · Phaser in a chunk of its own

| Build | Decision and evidence |
|---|---|
| after `f5f8a77` | The last deferred item, the build's chunk-size warning. The one 1.35 MB `main` chunk was almost all Phaser, so every deploy, even a one-line game change, renamed it and the iPad fetched all of it again. Phaser now gets its own chunk (`vite.config.ts`): the game's code is 144 kB, and Phaser's 1.2 MB file keeps its name until Phaser itself changes. Phaser ships as one prebuilt file that cannot be split further, so the warning limit sits just above it (1,250 kB); any other chunk that large still warns. |

**Checks.** Simulated only. The build no longer warns. Changing a game constant renamed `main` but left `phaser-Jt__PiWe.js` as it was. The built game loads all three scripts and runs the Switchyard in headless Chromium at 834 × 1112, with the same console warnings as before the split (the autoplay notice and the headless GPU's ReadPixels notices). Lint, format, `npm run typecheck`, 539 tests and the tools build pass. **Not played on the iPad**: the first load after this deploy should fetch Phaser once, and later deploys should not fetch it again.

**Next question.** The deferred list is clear. Edward: an iPad playtest of the current build, then play feel?

## 2026-12-18 · Roadmap: keep splitting main.ts

| Build | Decision and evidence |
|---|---|
| after `90be5b3` | Edward asked that splitting the rest of `main.ts` stay on the roadmap. The roadmap still said to keep `FlightScene` whole and split only where a test needs a seam, which predates his decision of 2026-12-17. Phase 6 now records that decision and what is done (steering, the encounter table, the enemy handlers), and lists the areas left: drones, the fighter's weapons, effects, the page around the game, the frame loop and the opening. Each will follow the handlers' method: a plan first, one PR per piece with identical traces, and tests for what moves. Phase 5 no longer forbids splitting first. |

**Checks.** Documentation only; format check passes.

**Next question.** Which area to plan first; drones are the largest left.

## 2026-12-18 · Roadmap: ship speed in flight

| Build | Decision and evidence |
|---|---|
| after `3a4f6d2` | Edward asked to add changing the ship's speed while playing. It is on the roadmap under "Controls and tools", with the speed as it stands (fixed at 210 px/s in `src/steering.ts`) and the design questions to settle first: the control on each input, gears or a smooth range, how it shows, whether it persists, and whether the demo and traces stay fixed. |

**Checks.** Documentation only; format check passes.

**Next question.** Edward's answers to those design questions, after his playtest.

## 2026-12-18 · Recordings across district borders and into the Super Warden

| Build | Decision and evidence |
|---|---|
| after `57c4e3e` | Edward asked whether splitting `main.ts` could affect the section transitions. The section logic (which section is current, the header title, new waves and mirroring, the encounter beat, the valley fly-in, the retreat) never left `advance`, and the recordings already crossed three or four section boundaries each. But every flight recording ran 40 s from a district's start, so none crossed from one district into the next, none flew Crown Gate, and none saw the retreat and the Super Warden's arrival. Two new recordings fly 90 s each: `crossing-port-yard` (the Neon Port into the Switchyard, downing its patrol) and `crossing-crown-boss` (Crown Gate's two patrols, the retreat, and the Super Warden's arrival). Every later split must keep them identical too. |
| AGENTS.md | Edward asked for playtest requests as clickable links, never URL arguments to type. The rule is now in the Shmup project rules. |

**Checks.** Simulated only. Both new recordings repeat exactly on a second run. Recorded with today's harness on `e2b07f5`, the last commit before the enemy split began, both are identical to today's `main` apart from the Super Warden's meter and beam lines, which that code did not log. So the enemy split left these transitions unchanged. The two take about 45 s together. **Not played on the iPad**: [Neon Port into Switchyard](https://funkatron.github.io/Shmup/?loadout=max&encounter=port) (fly about 80 s) and [Crown Gate into the Super Warden](https://funkatron.github.io/Shmup/?loadout=max&encounter=crown) (the boss arrives at 80 s).

**Next question.** Edward's playtest, then the plan for splitting out the drones.

## 2026-12-18 · Design: enemies fear the patrol Warden

| Build | Decision and evidence |
|---|---|
| after `f60a593` | Edward remembered asking for enemies to keep away from a Warden out of fear. It was recorded in [#57](https://github.com/funkatron/Shmup/issues/57) but never built or designed. His answers: they keep their distance and hold fire, for the patrol Warden only (the Super Warden already clears the sky), designed now and built after the drone and weapon splits. The design is [on #57](https://github.com/funkatron/Shmup/issues/57#issuecomment-7829752748): an eased push out of a circle that moves with the Warden, since its figure of eight covers most of the upper screen; no firing within a wider circle; pure functions in a new `src/warden-fear.ts`, applied by each handler. The roadmap's pacing entry now points to it. |

**Checks.** Documentation only; format check passes.

**Next question.** Still open on #57: should the roof guns, which cannot move, hold fire near the Warden (proposed yes), and should the curtain gates pause for it (proposed no)?

## 2026-12-18 · Warden fear: the last two answers

| Build | Decision and evidence |
|---|---|
| after `c1704a4` | Edward settled the two open questions on [#57](https://github.com/funkatron/Shmup/issues/57#issuecomment-7843564706). The roof guns hold fire near the patrol Warden, as every other enemy does, though they cannot move. The curtain gates pause while it is on screen: a curtain due then is skipped, not saved up, so the Warden fight stays clear. The design is now complete; it is built after the drone and weapon splits. |

**Checks.** Documentation only; format check passes.

**Next question.** Edward's playtest, then the drone split plan.

## 2026-12-18 · Edward's Tune run on 7d3dafa becomes the defaults

| Build | Decision and evidence |
|---|---|
| after `7d3dafa` | Edward slowed the game and spread out the enemies' arrivals, because three enemy types often crossed the screen at once. He chose to ship all of his gameplay values (59 of them, across the drones, scouts, raider, carrier, frigate, strikers, stalkers, Reapers, bastions, both Wardens, the enemy speeds and the join passes). Not shipped: his playtest switches (cannon and missiles at level 4, four drones, invulnerable, hit areas shown) and the Reapers' side-to-side reach of 110, since the valley twins would overlap by 10 px; it stays at 100. |
| Frigate entry | At the new patrol height of 145 px, the fixed 150 px drop-in would start the frigate on screen at y = −5 and pop it in. It now drops from at least 55 px above the screen whatever the height, with a test for every height the slider allows. |
| Opening ramp | With the new join passes, the full script now starts on the tenth pass (90 s), two passes into the Switchyard. Edward would rather lengthen the Neon Port to hold the extra passes; that is the next change. |
| Speed note | Edward's export showed the opening fly-in as slow as 2 fps, with an 838 ms frame (341 ms on `3054a3a`). Noted, not investigated, at his request. |

**Checks.** Format, lint, typecheck, the 540 tests, the build and the tools all pass. Tests that pinned the old numbers now pin Edward's; the equivalence tests set the old values explicitly. As expected for new values, the recordings change (all but `input`, the plain-input recording); `input-demo` changes because the demo pilot reacts to the enemies. **Not played on the iPad**: [Neon Port](https://funkatron.github.io/Shmup/?loadout=max&encounter=port) and [Switchyard](https://funkatron.github.io/Shmup/?loadout=max&encounter=yard).

**Next question.** How many passes to add to the Neon Port, and clearer Tune labels that say where each value is measured from.

## 2026-12-18 · A twelve-pass Neon Port

| Build | Decision and evidence |
|---|---|
| after `2889679` | Edward's new join passes start the full script on the tenth pass (90 s), two passes into the Switchyard. He chose to lengthen the Neon Port instead: it now has 12 passes (120 s), so the build-up fits, followed by three full passes as before. The four new passes keep alternating bends with no gates. Every later district, the twin Reapers and the Super Warden arrive 40 s later: the boss at 7:20. The README's route table moves with it. |
| Recordings | The Neon Port-to-Switchyard crossing now flies 130 s (7800 frames). |

**Checks.** Format, lint, typecheck, 540 tests, the build and the tools pass. Tests that pinned district times move by 40 s. Recordings against `main`: Port, Reactor, boss, Crown-to-boss crossing, lock and input recordings are identical. The Switchyard changes as intended: its first two passes now fly the full script instead of the end of the build-up. The valley changes only in the route time stamped on building damage (40 s later). The Port crossing differs because it now flies longer. **Not played on the iPad**: [Neon Port into Switchyard](https://funkatron.github.io/Shmup/?loadout=max&encounter=port) (fly about 2 minutes).

**Next question.** Tune labels that say where each value is measured from, then the enemy tool's twin Reapers, measurement guides and Tune link.

## 2026-12-18 · Tune labels name their zero point

| Build | Decision and evidence |
|---|---|
| after `bfabc42` | Edward could not tell what a Tune value was measured from: "150 pixels from where, the top?" Every enemy height now says "below the top of the screen", every side-to-side reach says "either side of" the screen's centre, its lane or its centre line, dives say "below its highest point", fan and salvo spreads say "between the outermost shots", and the beam and blade arcs say "centred on where it aimed". The Enemy behavior note adds that distances are pixels on the 360 × 480 play area. Only the wording changes: keys, saved values and exports are unchanged. The enemy tool shares the same labels. |

**Checks.** Format, lint, typecheck, 543 tests (3 new, which fail on the old labels), the build and the tools pass. In headless Chromium at 834 × 1112 the longer labels wrap onto a second line in the Tune panel without overlapping the sliders, and the console shows only the usual audio and WebGL notices. **Not checked on the iPad**: [open Tune](https://funkatron.github.io/Shmup/?loadout=max&encounter=port&tune) and read a few enemy sections.

**Next question.** The enemy tool: twin Reapers, measurement guides while dragging, and opening it with the Tune panel's values.

## 2026-12-18 · Enemy tool: twin Reapers and measurement guides

| Build | Decision and evidence |
|---|---|
| after `ac2d20d` | Edward asked for the tuning tools to make values clear and animated, for example twin Reapers in the real play area. The enemy behavior tool already animated each enemy at 360 × 480, but flew only the lone valley Reaper. Its Reapers now take a **Flies as** choice: one Reaper (Lower Valley) or the twins (Crown Gate), each with its own state as in `src/handlers/reaper-handler.ts`, the right twin opening half a second later, and both paths drawn. While a slider has focus, the preview draws what it measures (`tools/enemy-behavior/guides.ts`): a ruler down from the top edge for heights, from the highest point for dives, above and below the patrol line for bobs; arrows either side of each centre line for reaches (the twins' at half the value, on their own lanes); a wedge centred on the line to the fighter for fan, blade and beam arcs; a circle for blade length and the scouts' hold-fire distance. Weaves are measured from the squadron leader's weave-free line, and arcs and blade reach are drawn around each twin. Because iPad Safari does not focus a dragged slider, a guide shown by dragging fades 1.5 s after the last change unless its slider has focus. `src/reaper.ts` exports its lane table for the guides. An independent review agent checked the change (Copilot is out of review quota); its three findings are fixed. |

**Checks.** Format, lint, typecheck, the tests (8 new, for the guides) and the tools build pass. In headless Chromium the twins fly both lanes with no console errors, and the reach, height and fan guides line up with the drawn paths and the fighter. **Not checked on the iPad**: the published tool is republished after the merge.

**Next question.** Opening the tool with the values from the game's Tune panel.

## 2026-12-18 · Enemy tool: load the game's Tune values

| Build | Decision and evidence |
|---|---|
| after `92fca53` | Edward asked to see his in-game Tune values in the enemy tool. The game (GitHub Pages) and the tool (a claude.ai page) cannot share saved values, and the tool's page takes nothing but a plain `#name` in its link, so the tool reads the text the Tune panel already copies. **Load values from the game's Tune panel** (`tools/enemy-behavior/tune-import.ts`) replaces the tool's enemy values with the pasted ones (**Undo load** brings back the earlier ones, so unsent changes are never lost): behavior sliders matched by enemy name and label, and sizes and speeds. It says how many lines belong to the fighter, weapons or join passes, and names any enemy line it cannot match, such as one whose label has changed since that build (today's relabelling means copies from before `ac2d20d` will list most position values that way). |

**Checks.** Format, lint, typecheck, the tests (5 new, which round-trip through the game's own `tuningSummary`) and the tools build pass. In headless Chromium a pasted copy loaded three values, counted one weapon line and named one old label, with no console errors. **Not checked on the iPad**; the tool pages are updated after the merge.

**Next question.** Build the Warden fear behaviour (#57).

## 2026-12-18 · Independent agent reviews replace Copilot

| Build | Decision and evidence |
|---|---|
| after `0cb049b` | Copilot ran out of review quota on #109, and Edward asked to turn its reviews off and have a separate review agent check significant changes before merge, kept token friendly. AGENTS.md now says what counts as significant and how to brief the reviewer: a smaller model, the diff by reference, focused questions, about 250 words of verified findings. The repository's "Copilot review for default branch" ruleset could not be changed from this session (the GitHub proxy refuses ruleset writes), so Edward disables it in Settings → Rules → Rulesets. |

**Checks.** Documentation only; format check passes.

**Next question.** Build the Warden fear behaviour (#57).

## 2026-12-18 · Warden fear (#57)

| Build | Decision and evidence |
|---|---|
| after `c21f26b` | Built the fear behaviour Edward chose for #57. Only the patrol Warden is feared. While it is on screen and alive, a fear strength eases from 0 to 1 over **0.4 s** (and back to 0 once it leaves or falls), centred on the Warden (`src/warden-fear.ts`). Every other enemy is pushed out of a **110 px** circle around its centre (the hull is 120 px wide), by the depth it is inside times the strength, so nothing jumps at the edge and a pushed enemy rejoins its path once clear. Enemies nearer than **160 px** hold fire: scouts, raiders, frigates, strikers, stalkers, Reapers and roof guns skip that volley but restart their cooldown, so they fire on schedule once clear (a frigate salvo already igniting still launches). Missile-curtain gates pause while the Warden is on screen; a curtain due then is skipped, not saved up. The three values are Tune sliders in a new **Fear** group under **Warden patrol**, and the enemy tool draws them as circles around the Warden. The carrier now bends off its crossing line rather than its drawn height, so its push cannot build up; its tests were changed to say so. |

**Checks.** Format, lint, typecheck, all 569 tests (13 new: the fear module, raider push and hold-fire, carrier bend, frigate hold-fire, Reaper hold-fire, the curtain pause, the tool's circles), the production build and the tools build pass. Flight recordings: Neon Port, Lower Valley and Super Warden are identical, as are the inputs and the lock recording. Arc Reactor and both crossings change from the first Warden pass; in the recorded Switchyard runs the Warden is shot down before any enemy comes within 191 px or a curtain falls due, so those are identical too. In headless Chromium, Arc Reactor and Crown Gate fly with no console errors. **Not checked on the iPad.**

**Device feedback.** After the merge (`b574f6a`), Edward played it on the iPad: "It looked great." The starting values stay.

**Next question.** The drone split plan.

## 2026-12-18 · Plan: move the drones out of `main.ts`

| Build | Decision and evidence |
|---|---|
| after `b574f6a` | First area of roadmap phase 6. [drone-split-plan.md](drone-split-plan.md) moves the drones' state and frame steps into three modules under `src/drones/` (formation strip, drone wing, drone beams), one PR each with identical traces, plus a closing PR. Each module gets a context type and unit tests, including the reserve rule from phase 4. The expansion airframes stay put: they draw enemies, not drones. |

**Checks.** Documentation only; format check passes.

Edward then added his Defensive formation design (guard circle three fighter-widths across, 4 × fire rate, smaller beams, 3 × turn speed, guard locks with red dashed lines, and a ram that costs 1 HP); it is step 5, built on the new modules.

Edward approved the plan, splitting first, and asked that Defensive drones fire without the cannon held.

**Next question.** Step 1, the formation strip.

## 2026-12-18 · Free moves to the end of the formation cycle

| Build | Decision and evidence |
|---|---|
| after `005dbf8` | Edward asked to move Free to the end of the drone formation cycle. The order is now Ahead → Defensive → Roll → Spread → Trailing → Free (`formationNames` in `src/formation-hud.ts`), which also orders the formation strip's pictograms. The flight recordings that fly Free now cycle five times rather than once. The demo's "Tap X" lesson cycles once, so it now shows Defensive. |

**Checks.** Format, lint, typecheck, all 570 tests (1 new, the cycle order) and the build pass. All 13 flight recordings are identical. The two input recordings differ only in the formation name they log. A small change inside one module, so no agent review. **Not checked on the iPad.**

**Next question.** Step 1 of the [drone split](drone-split-plan.md), the formation strip.

## 2026-12-18 · Drone split, step 1: the formation strip

| Build | Decision and evidence |
|---|---|
| after `49955d3` | Step 1 of the [drone split](drone-split-plan.md). `src/drones/formation-strip.ts` now owns the formation in use, the strip's show timer, what it last drew and the flying drone count. The class carries the strip's drawing and its colours. `main.ts` keeps the ink, the page's formation label and the cockpit voice, and reads the current formation from `strip.name`. The test double's recording ink is exported as `recordingInk` so non-enemy tests can use it. |

**Checks.** Format, lint, typecheck, all 577 tests (7 new: cycling, lighting only the current formation, showing after a change, showing when the drone count changes, redrawing only on change, nothing drawn with no drones, reset) and the build pass. All 15 recordings are identical.

**Review.** An independent review agent found no regressions. Its one optional gap, that nothing tested which pictogram is lit, is now covered.

**Next question.** Step 2, the drone wing.

## 2026-12-18 · Drone split, step 2: the drone wing

| Build | Decision and evidence |
|---|---|
| after `0995acd` | Step 2 of the [drone split](drone-split-plan.md). `src/drones/drone-wing-state.ts` now owns the drones and their health, the reserves, each drone's lock, the Roll orbit, the scan timer and the fighter's path for Trailing. It carries launching, damage and reserve launch, the loadout count, forgetting a target, and the whole frame step. The scene hands it a small `DroneContext` (fighter, drone sprite, burst, lock cue, enemy half width) and reads `wing.drones` and `wing.locks` for the beams, lock rings, hit areas, shot interception, pause panel and tuning summary. The full-loadout test for banking a reserve on a chip is now `chipBanksReserve`, covering the phase 4 behaviour without the scene. The trace harness reads the drones from the wing. |

**Checks.** Format, lint, typecheck, all 590 tests (13 new: launch, damage tints and reserve launch, loss with no reserve, dropping drones and their locks, contact damage once per touch, Free locks own and shared targets, Defensive locks shots nearest the fighter, dropping a target that leaves, clearing locks in Ahead, forgetting a destroyed target, Trailing and its restart, the reserve rule) and the build pass. All 15 recordings are identical.

**Review.** An independent review agent found no behaviour changes. It showed that the Trailing restart test would pass without the restart; the test now fails without it (checked by removing the call).

**Next question.** Step 3, the drone beams.

## 2026-12-18 · Drone split, step 3: the drone beams

| Build | Decision and evidence |
|---|---|
| after `7179b08` | Step 3 of the [drone split](drone-split-plan.md). `src/drones/drone-beams.ts` now owns the beams in flight and the volley clock. It carries firing a volley (Free and Defensive only from drones locked on a visible target), each beam's sweep through enemies, enemy shots and buildings, its glow, and clearing beams at the valley fly-in. The scene implements a `BeamContext` (ink, flight stats, volley sound, enemy and building damage, wall sparks, enemy sizes) and calls `beams.update` and `beams.volley` at the same points of the frame as before. The trace harness reads the beams from `scene.beams`. The only drone code left in `main.ts` is the three module instances, their contexts, the strip's ink and the X button's edge latch; `main.ts` is down from 1,916 to 1,673 lines over the three steps. |

**Checks.** Format, lint, typecheck, all 601 tests (11 new: forward volleys and their counts, no fire with the cannon released, locked-only fire in Free and Defensive with the clock waiting for a lock, the volley interval, one hit per enemy, the reach at its edges, passing wide enemies, destroying crossed shots with one beam hit per beam, stopping at a wall, leaving the playfield, clearing) and the build pass. All 15 recordings are identical.

**Review.** An independent review agent found no behaviour changes. Its nit, that the reaches were tested only far from their edges, is covered by a new edge test.

**Next question.** Step 4 closes the area; then step 5, the Defensive guard.

## 2026-12-18 · Drone split, step 4: area closed

| Build | Decision and evidence |
|---|---|
| after `f2321fd` | The drones are out of `main.ts` (PRs #118–#120). The roadmap's phase 6 list now counts them as done and moves the expansion airframes under the effects, since they draw enemies. The plan's status is updated. |

**Checks.** Documentation only; format check passes.

**Next question.** Step 5, the Defensive guard.

## 2026-12-18 · Defensive guard (drone plan step 5)

| Build | Decision and evidence |
|---|---|
| after `eadbfa5` | Edward's Defensive design, built in the modules the drone split created ([plan, step 5](drone-split-plan.md)). Defensive drones guard a circle around the fighter, three fighter widths across (78 px radius), drawn as a faint ring. They lock only enemy shots and missiles inside it, picking every frame rather than every quarter second. Each lock is marked with the existing circle and a new red dashed line from its drone (`src/drones/guard-marks.ts`). They fire on their own without the cannon, every 0.125 s (four times as often), with beams half as long and half as wide, and turn three times as fast. A shot within 32 px of the fighter's centre (twice its hit radius) sends the nearest free drone dashing at it at 1,500 px/s (`ramDrone`). The existing Defensive catch then destroys the shot and costs the drone 1 HP, so a third ram loses it. All six values are new **Defensive** sliders under **Drone lasers**, in the Tune panel and the weapons tool, and the hit-area overlay draws the ram circle. |

**Checks.**
- Format, lint, typecheck, the build and the tools build pass.
- All 615 tests pass, 14 of them new:
  - locking only inside the circle, at once
  - dropping a lock once its shot leaves the circle
  - the circle following its slider
  - only the nearest drone rams, and only in Defensive
  - a 350 px/s side shot is rammed before it reaches the fighter, costing 1 HP
  - the 3× turn
  - the ram dash
  - auto-fire every guard interval
  - no wait carried over from a slower formation
  - half-size beams
  - the cannon still needed elsewhere
  - the dashes and the marks
  - the slider round trip
- All 15 recordings are identical: they fly Ahead and Free.
- In headless Chromium at 834 × 1112, Switchyard in Defensive with the full loadout shows the ring, the delta and the strip, with no console errors.
- **Measured, not caused by this change:** with the fighter left idle at the start position, all four drones are lost within about 3 s of the loadout arriving. `main` loses them the same way (0 of 4 left, 5–6 hits taken in both).

**Not checked on the iPad.**

**Review.** An independent review agent found no must-fix bugs. Fixed from its notes: a wait left over from a slower formation no longer delays the first Defensive volley (the clock is capped at the current interval, with a test); the hit-area ram ring no longer shows during the valley fly-in; and a test line that only compared two shipped defaults is gone.

**Next question.** Edward's playtest of Defensive: are the ring, the rams and the fire rate right?

## 2026-12-18 · Defensive in the weapons tool

| Build | Decision and evidence |
|---|---|
| after `7ec074b` | Edward could not test Defensive against missiles in the weapons tool: its drone page flew a fixed row firing straight ahead, with nothing firing back. The **Drone lasers** page now has a **Formation** choice, Fixed row (as before) or Defensive, and with Defensive an **Incoming** choice: nothing, enemy shots, enemy missiles, or both. Defensive runs the game's own `DroneWing` and `DroneBeams` (src/drones) and the game's catch and fighter-hit rules (src/enemy-shot.ts), in the game's frame order, through the new `tools/weapons/guard-preview.ts`. The incoming fire is the tool's own: one round every 0.45 s from nine points around the top and upper sides, in turn, aimed at the fighter at the raider's shot speed (350 px/s) or the frigate's missile speed (220 px/s). Lost drones are replaced so the preview keeps going; the stats line counts rounds shot down, rounds taken by drones, hits on the fighter and drones lost. The page draws the game's guard ring, lock circles, red dashed lines and enemy missile plume. The Defensive sliders write onto the game's rule object, as tune mode does, so they change the preview live. |

**Checks.**
- Format, lint, typecheck, the build and the tools build pass. The tool, which the project typecheck does not cover, also passes `tsc` with `tools/weapons` included.
- All 627 tests pass, 12 of them new (tools/weapons/guard-preview.test.ts): aiming, the shot and missile mix, nothing fired with nothing incoming, every round reaching a fighter with no drones, four Defensive drones stopping shots, missiles and both, lost drones replaced, beams striking the target, and reset.
- **Measured** over 20 s with the fighter still: with no drones 40–41 rounds hit the fighter; with one, two or four Defensive drones none do, and 6–9 drones are lost.
- In headless Chromium at 834 × 1112: the choices show only on the drone page, Incoming only with Defensive, both persist across a reload, and there are no console errors.

**Not checked on the iPad.**

**Next question.** Does the preview show what Edward needs to tune Defensive against missiles?

## 2026-12-19 · Defensive tuning: guard circle, beam size, beams that only stop fire

| Build | Decision and evidence |
|---|---|
| after `96dcc40` | From Edward's weapons tool paste on build 96dcc40: the guard circle's radius is now 89 px (was 78, three fighter widths across), and Defensive beams are 20% of a normal beam's length and width (was 50%). Edward also asked that Defensive beams not pass through projectiles and not damage enemies. A Defensive beam now harms only enemy fire. It is spent on the first shot along its path, nearest the drone first, and passes over enemy hulls without damaging them. **Assumption:** it does not damage valley buildings either, but it still stops at a wall and sparks there. Beams from the other formations are unchanged. |

**Checks.**
- Format, lint, typecheck, the build and the tools build pass.
- All 629 tests pass. There are 2 new beam tests: a Defensive beam stops at the nearer of two shots in line and is gone, and it neither damages an enemy nor a building, while still stopping at a wall. Both failed before the change. The weapons tool's target test now expects the reverse of what it did: Defensive beams leave the target unharmed while still shooting rounds down. Edward asked for this change.
- All 15 recordings are identical, since they fly Ahead and Free.
- **Measured** in the weapons tool's preview over 20 s with the fighter still: with no drones, 40–41 rounds hit the fighter. With 1, 2 or 4 drones none do, and 3–9 drones are lost.
- In headless Chromium at 834 × 1112, Switchyard with the full loadout in Defensive shows no console errors.

**Not checked on the iPad.**

**Next question.** Should Defensive beams damage valley buildings? They don't for now.

## 2026-12-19 · Full screen button

| Build | Decision and evidence |
|---|---|
| after `2fc8b86` | Edward asked for a button to make the game area full screen. He chose to show the playfield and touch deck only. **Full screen** in the header puts the whole page in full screen through the Fullscreen API (new `src/full-screen.ts`, with the webkit-prefixed calls for older iPadOS Safari). While in full screen, the header, including the score line, is hidden. The playfield grows into the space it leaves, and also into the deck's space when controls are hidden. Floating **Pause** and **Exit full screen** buttons sit in the top-right corner, and Esc also exits. The Pause button presses the header's Pause and copies its label. Space fires the cannon, so entering full screen takes focus off the header button instead of moving it to Exit; otherwise the first cannon press would leave full screen. The button is left out where the browser cannot go full screen, as on iPhone. The render resolution is still chosen at load, so in full screen the canvas is scaled up slightly with CSS. |

**Checks.**
- Format, lint, typecheck and the build pass.
- All 634 tests pass, 5 of them new. They cover entering and leaving with the standard and webkit APIs, no button without the API or with it turned off, and nothing changing when the browser refuses.
- In headless Chromium at 834 × 1112 on Switchyard: before full screen the playfield is 698 × 931. The first try did not grow, because hiding the header moved the playfield into the header's auto-height grid row; the full-screen grid rows fix that. After the fix the playfield grows to 755 × 1007 and the header hides. Space fires without leaving full screen. Tab reaches Exit, and Enter on it restores the page. There are no page errors.

- After the review fix, in headless Chromium: the floating Pause pauses the game, shows the stats with the score, and reads Resume. The P key brings it back to Pause. Leaving with the keyboard returns focus to Full screen.

**Review.** An independent review agent found one must-fix problem. The header held the only touch Pause, so touch play could not pause in full screen. It is fixed with the floating Pause. Its nit is also taken: focus returns to Full screen after leaving from the keyboard. It also noted that the score is hidden, which Edward chose. Sound can't be switched in full screen either; it can be switched before entering.

**Not checked on the iPad.** In particular: Safari's own full-screen controls, the safe areas, and both orientations.

**Next question.** Is the Exit button's corner position right on the iPad?

## 2026-12-19 · Arcade display in the playfield

| Build | Decision and evidence |
|---|---|
| after `646ebe7` | Edward asked for a more put-together, arcade-style display in place of the header's score line. He chose a bar inside the playfield showing the score, high score, stage, weapon levels and hits taken. The display is traced in the game's vector style. New `src/vector-font.ts` has capitals, digits, `+` and `-` drawn as straight strokes on a 6 × 10 grid, with a slashed zero. New `src/arcade-display.ts` draws a top bar over a dark band with a cyan hairline: **1UP** (or **DEMO**) and the score on the left, **HI SCORE** in the centre, the stage and **HITS** on the right. Labels are arcade red, numbers white-hot over a cyan glow, and the stage is gold. The weapon levels sit along the bottom-left edge in the pickup chips' colours (**C**, **M**, **D**, and **+n** for reserves). The display is redrawn only when something on it changes. New `src/high-score.ts` keeps the best score in local storage under **`surrender.highScore.v1`** (a whole number, 0 when missing or unreadable). Demo flights and invulnerable flights never set it. The header's stage and score elements are gone. The Super Warden debrief's "MERIDIAN CLEAR" now shows as the stage on the display. Edward also relaxed the screen-reader requirement for the game, recorded in AGENTS.md. |

**Checks.**
- Format, lint, typecheck and the build pass.
- All 655 tests pass, 21 of them new:
  - the font: every glyph drawn and distinct, 0 told from O, lowercase drawn as capitals, unknown characters left blank, bounds, alignment;
  - the display: contents, demo label and reserves, everything inside the playfield even for "MERIDIAN CLEAR" and an 8-digit score, the band and the bottom row, draw order, the redraw key;
  - the high score: round trip, malformed values read as 0, blocked storage, only counted flights rising.
- One boss test no longer checks the removed header stage element. That element is gone by design.
- Recordings: the 13 flight recordings differ only by the new display's graphics object in each frame's object list, with no other line changed. The 2 input recordings are identical.
- In headless Chromium at 834 × 1112, Switchyard with the full loadout shows the top bar and the weapon row in place, with no page errors.

**Review.** An independent review agent found no must-fix bugs. It confirmed:
- the display survives a scene restart;
- the high score is safe with blocked storage;
- nothing still queries the removed elements;
- the per-frame key is cheap.

Its one minor point is fixed. In tune mode, turning invulnerable off mid-flight could let points earned while invulnerable set the high score. Now a flight that scores while invulnerable stops counting for good (`stillCounts`, with a test).

**Not checked on the iPad.** Not checked in a browser: the debrief title appearing on the display after the boss.

**Next.** Moving the header's buttons into a service row in the touch deck. Hiding controls will then remove the whole deck, and a three-finger tap will bring it back.

## 2026-12-19 · Header retired: service row in the touch deck

| Build | Decision and evidence |
|---|---|
| after `e9eb579` | Edward said the header's buttons and its score line were temporary. He chose a service row in the touch deck, and asked that hiding the touch controls remove them completely, with a three-finger tap to bring them back. The header is gone. The deck is now a three-column grid: the D-pad, then the service row with **Pause**, **Sound**, **Hide controls**, **Tune** and **Full screen**, then Y/B/X. Under the service row are the status hint, the build line (now one line) and the **Watch demo** link, plus the tune frame meter. **Hide controls** now removes the whole deck (`display: none`), so the playfield grows into its space. New `src/three-finger-tap.ts` shows it again when a third finger touches down anywhere. A controller still hides the deck automatically. The pause panel now ends with the build line, so the build can be read while the deck is hidden. **Full screen** is a single toggle in the row that reads **Exit full screen** while active, and Esc also exits. The floating Pause and Exit buttons are gone, as Edward asked. A `ResizeObserver` on the flight area refits the playfield as soon as the deck appears or disappears. |

**Checks.**
- Format, lint, typecheck and the build pass.
- All 660 tests pass. New tests: the three-finger tap fires on the third finger, not on one, two or a fourth, and stops when its signal aborts; H toggles the deck once per press, even while paused.
- Headless Chromium at 834 × 1112 with `?tune`, and at 1280 × 800:
  - The service row fits on one line.
  - **Hide controls** removes the deck and the playfield fills the screen (screenshot).
  - A synthetic three-finger `touchstart` brings the deck back.
  - **Full screen** toggles its label.
  - The pause panel ends with the build line.
  - There are no page errors.
  - Headless Chromium draws at about 9 fps, so size readings taken right after a change lag one step. The screenshots show the final layout.

**Review.** An independent review agent found one must-fix: on a desktop without touch, hiding the deck left no way to bring it back. Fixed: the H key shows or hides the deck, through the same toggle as the **Hide controls** button, and the keyboard hint names it.

**Not checked on the iPad.** Specifically:
- ~~the three-finger tap on hardware, where iPadOS has its own three-finger gestures;~~ Edward (2026-12-20, iPad): the three-finger tap worked well.
- ~~the deck with the Lite 2 connected;~~ Edward (2026-12-20, iPad and Lite 2): worked as expected.
- ~~Safari's full-screen controls.~~ Edward (2026-12-20, iPad): worked as expected. Still open: Esc on a keyboard to exit full screen, untested because no keyboard was at hand.

## 2026-12-25 · Review against the PC Engine and Genesis shooters

Edward's goal (2026-12-25): turn Surrender into a shooter comparable to the classics on the NEC PC Engine and Sega Genesis. He asked for a comprehensive review of the game so far.

**What was done.** A review of commit `02682d3`, written up in [game-review-2026-12-25.md](game-review-2026-12-25.md). Nine review agents each took one area: player and weapons, enemies and bosses, stages, visuals, audio, game structure, controls, technology and a headless playthrough. A second agent tried to disprove each report against the code. Of 140 findings, 1 was refuted and dropped and 57 were corrected. A final critic checked the written document; its 11 wrong claims and 12 plan problems are fixed in the committed version. No game code changed.

**Verdict in one line.** One well-made encounter, not yet a game: the feel, the look and the drone wing are strong, and the missing parts are a survival model, more stages and enemies, music, and a title-to-ending session.

**Checks.** Simulated only: headless Chromium at 834 × 1112 with a scripted fighter, at 5 to 11 fps. The test suite was not re-run for the review. Nothing was played on the iPad and nothing was listened to.

**Decisions (Edward, 2026-12-25).** He answered all eight; the table is at the top of section 7 of the review. Three lives. Drones are armour in every formation (not the recommended option). 0.1.0 sits at the end of M0. Fixed 1/60 step after an iPad feel check. Glass Meridian splits at the valley into two stages, with a stage target of four to five minutes. Synthesized, pre-rendered music. Six stages. A hit-radius slider and a speed control trial.

**Next.** Whether to start M0, the iPad baseline session and the small fixes. Open from the answers: whether drone reserves stay uncapped, and a boss for the first half of Glass Meridian.

## 2026-12-25 · Baseline milestone (M0): small fixes

Edward said to start the baseline milestone of the review's plan. This entry covers the fixes that change no approved value. The trace summary tool and the iPad session are separate.

| Fix | Before | After |
|---|---|---|
| Cannon tapping | Releasing the button zeroed the cooldown, so fast taps beat the approved 8 volleys a second. | The cooldown keeps running while the button is up (`cannonTrigger` in `src/cannon-fire.ts`), the same rule the drone volley has had since PR #21. A press made during the cooldown is remembered and fires when the cooldown ends, so a quick tap is never lost. A rested cannon still fires on the press. |
| Building shake | Phaser multiplies a shake by the canvas width and the zoom, so a tower's fall threw the picture about 3 px on a ×1 canvas, 26 px at ×3 and 46 px on the iPad's ×4. | `src/camera-shake.ts` divides by the zoom squared. The throw is the intended 0.8% of the playfield (about 3 px) at every scale. |
| Leaving the debrief | **Fly again** linked to `./`, dropping the encounter and loadout, and no controller button worked after the boss. | The link keeps the page's options and takes focus, so Enter follows it. A fresh press of the cannon button or Start follows it from the controller (`src/fly-again.ts`). It waits until the report has finished typing. A button still held from the fight does nothing, and Start held across the reload does not pause the new flight. |
| Weapon levels on the display | The colours were the old chip textures' (green, cyan, violet), and the cannon was lettered C. | The display takes each chip's drawn colour (green, orange, cyan) from `chipColors`, and letters the cannon **P** as the chip does. The letter goes beyond the review's list, which named only the colours. It is the same mismatch, and **C** was the agent's own choice in PR #126, not a value Edward set. It is one line to change back. |
| Fly-in prompts | "Lower Valley fly-in" and "Brace for rooftops · Steer" went only to the deck's status line, which is hidden with a controller connected. | The arcade display also sets them as a notice under the top bar, in the stage's gold. |
| Second chip drop | A carrier downed while a chip was falling replaced it with the next kind, so the first chip was lost from the cycle. | The new drop takes the falling chip's kind and the cycle stays where it was (`nextChip`). Still one chip at a time; several at once waits for the pickups module in M1. |
| Docs | The chip comment said C; the spec gave the frigate 14 HP; the roadmap gave the patrol Warden 10 HP; the README named the SN30 Pro and a violet drone chip. | The comment says P; the spec says 16 HP (Edward's Tune values of 2026-12-18); the roadmap says 100 HP; the README names the buttons and the cyan D chip. |

Not done from the review's list, on purpose: "Controller detected" stays in the deck only, since it tells a controller player nothing they need mid-flight. The timeline's wording (it shows which enemies may launch, not that they do) is left for the stage-format work.

**Checks (simulated).**
- Format, lint, typecheck and the build pass. 681 tests pass, 21 of them new: the trigger (first press, held rate over two seconds, no gain from tapping at four rhythms, a remembered tap, no burst after a rest), the shake at four zooms, the fly-again link and button, the display's letters, colours and notice, the chip cycle, the fly-in prompt, and the debrief's link, focus and typed mark.
- All 15 seeded traces are identical before and after, recorded from a clean checkout of `b3cafa6` and from this change, and again after the review's fixes.
- Headless Chromium at 834 × 1112:
  - Held, the cannon fired 8.09 volleys a second. Tapped every other frame, 8.06: every tap fired and none beat the rate.
  - A tower's shake at ×3 is at most the intended 2.9 playfield px across (3.8 down), against 26 px before. The frames sampled reached 2.7 px.
  - The display showed P1 M0 D0 in green, orange and cyan, and "BRACE FOR ROOFTOPS - STEER" under the top bar during the fly-in. The notice cleared afterwards.
  - After the boss with `?loadout=max&encounter=boss`: the link kept both options and had focus. Holding the cannon button through the clear did not leave the debrief, and neither did Start pressed while the report was typing. Once it was typed, Start, and separately Enter, reloaded the same link.
  - The only console messages were Chromium's own audio-gesture and GPU notices.

**Review.** Three independent review agents checked the change (gameplay, the debrief and display, tests and docs). Fixed from their findings:
- Quick taps were being swallowed: a tap released before the cooldown ended fired nothing, so ten taps a second gave five volleys. The trigger now remembers the press.
- A press as the debrief appeared skipped it unread. The controller now waits for the report to finish typing.
- Start held across the reload could pause the new flight.
- A re-dropped chip could be of a track the tune panel had just filled. It now follows the cycle.
- The fly-in prompts were written in two modules. They now have one source, `flyInPrompts` in `src/valley-camera.ts`.
- Weak tests, a misplaced comment, a wrong PR number and two stale README lines.

Answered, not changed: the display's cannon letter (see the table). Left as a known gap: the scene's own wiring of these fixes (the button numbers, the shake's zoom) has no unit test, like the rest of `src/main.ts`; the headless check covers it once.

**Not checked on the iPad.** The shake is now much smaller than anything Edward has seen on the iPad, where it was about 46 px; whether a collapse still feels significant is his call. The notice's place and colour, the display's new colours, and Fly again from the Lite 2 are also unplayed.

**Next.** The trace summary tool, then Edward's iPad session and listening test.

## 2026-12-25 · Baseline milestone (M0): combat summary

**What.** `npm run trace -- summary` prints, for each of the five districts and the Super Warden, the peak enemy shots on screen, the hits the fighter took, the drones left, and the seconds to destroy each Warden, at loadouts 1, 2 and 4. It is the measurement the review asked for before any balance work. How it flies and what each column covers is in [enemy-combat-lab.md](enemy-combat-lab.md) and in the header the tool prints. Nothing under `src/` changed.

**How it was built.** A separate agent built it in its own worktree. Three independent review agents then checked it: one re-derived cells by hand, one ran mutants against the tests, one checked the game and the recordings were untouched. A fourth agent fixed their four findings:
- The seed changed nothing, because combat reads no randomness. The header now says each cell is a single sample.
- Kill times under "loadout N" were often flown with fewer than N drones. Each kill time now carries the drones at the start and end of the fight, as in `5.5@4-2`.
- The Boss row printed its 240 s cap as if it were the time flown. It now prints `<=240`.
- The header's text was untested and repeated the table's column titles. It is now built and tested in `tools/trace/summary.ts`.

Left as they are: the Warden's 1.5 s entrance is inside its kill time; the Lower Valley row opens with the 10 s fly-in; `tools/` is outside the compiler check, as the other tools are.

**Measured (simulated, headless Chromium, build `bdb0915`, the weaving fighter).** The parked fighter's table is in the tool's output.

```
Weaving fighter: holds the same buttons and flies left and right at full speed (210 px/s), turning
  105 px to each side of where it arrives: x 75 to 285 and back every 2 s. It reacts to nothing.
peak: the most enemy shots and missiles inside the playfield in one frame.
hits: hits the fighter took, terrain included.
drones: drones still flying when the flight ended, out of the loadout's N.
kill s: seconds from each arrival of the heavy target to its destruction, then "@" and the drones
  flying when it arrived. Where drones were lost during the fight, "-" and the drones left when it
  ended follow. ">" marks a target that was not destroyed in that many seconds on screen. A lone
  "-" means none arrived.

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

**What the numbers say.** These are implementation measurements of two scripted fighters, not player impressions.
- A patrol Warden takes 25 to 33 s to destroy at loadout 1 and about 3 s at loadout 4, close to a tenfold spread. The Super Warden goes from 97 s to 18 s.
- Drones rarely survive a district. Most rows end with none, even at loadout 4.
- A fighter that only weaves is hit 31 to 45 times in each later district at loadout 1. With three lives, the later districts cannot be passed without real dodging or far fewer shots.
- A parked fighter takes very few boss hits because the boss's fan has no centre shot. This is defect 5 in the review, now visible as a number.

**Checks.** Format, lint, typecheck and the build pass. 717 tests pass, 36 of them the summary's. A further independent reviewer checked the fix commit and found no defect, only a missing test for a drone lost in the frame the target arrives, now added. Two runs printed identical tables. All 15 seeded recordings were identical between the old tool and the changed one. The table is the same before and after the M0 small fixes.

**Next question.** With drones as armour and three lives (Edward, 2026-12-25), what hit count per district should a careful player expect? That target has to be set before M2 tunes enemy fire.

**Handoff.** The state of the work, Edward's decisions, the open questions and the next steps for a new session are in [handoff-2026-12-25.md](handoff-2026-12-25.md).

## 2026-12-25 · Groundwork milestone (M1): plan

**What.** A new session picked up from the handoff and wrote the plan for M1: [m1-groundwork-plan.md](m1-groundwork-plan.md). It is a draft for Edward. Nothing under `src/` or `tools/` changed, and the plan says no game code changes until he has seen it.

**What the plan holds.** Twelve PR-sized pieces in order: a browser smoke test in CI; one entry point for a hit on the fighter; split hit-radius constants; swept enemy shots (defect 12); fighter state and run state; the pickups module in three steps (rules moved, the trace tool reading a list, then several chips at once); the pad and keyboard action map; one save module; the hit-radius slider and two speed controls in the Tune panel (decision 8); and the fixed 1/60 s step (decision 4).

**Found while reading the code, and built into the plan.**
- The trace tool reaches into the scene by name (`scene.chip`, `scene.score`, `scene.stats`, `scene.ship.x` and more), so those names are a contract. The plan lists them, and keeps the fighter's position on its sprite for that reason.
- The summary tool takes pickups off the field by hiding `scene.chip`, so the chip's sprite has to stay the holder of its state until the tool reads a list (piece 5b).
- `addScore` is called for a terrain hit even when the cost is 0, and that call is what stops an invulnerable flight setting the high score. The single hit function keeps the call.
- Swept shots can turn a graze into a hit, so that piece may change a trace. The plan says how to show it and that a new baseline is Edward's call.
- There are no branch previews, so the fixed step's feel check has to happen on the live build.

**Checks.** Documentation only; no build or test was needed and none was run. The plan's line numbers and values were read from `main` at `cf6e578`. One claim in it is from memory and marked so: that Safari reports frame times rounded to a millisecond.

**Still open from M0.** Edward's iPad session with the Lite 2 and the listening test on the iPad's speakers. The version stays at 0.0.0 until he says otherwise.

**Edward's answers (2026-12-25), now in the plan.**
- The fixed step is merged as the default and judged by playing, and reverted if it feels wrong. This was not the proposed option (a link). The plan therefore puts it last, alone in its PR, with a frame-meter reading from Edward before it merges.
- The speed trial: R holds to slow; in gears mode L shifts down and R shifts up.
- The three saved keys keep their names.
- A browser smoke test goes into CI as M1's first piece.

**Next question.** The rule for several chips at once (piece 5c), before that piece is built. And Edward's word to start piece 0.

## 2026-12-25 · Baseline milestone (M0): Edward's iPad session and listening test

**Build.** Commit `6d281ad` on the live build, confirmed by Edward from the pause panel. Its game code is that of `45343e9` (PR #134); the commits since changed only `tools/` and `agents/`. The agent asked each check as a multiple-choice question and Edward picked the answers, so the wording below is the question's, and the choices are his impressions.

**Played on the iPad (player impressions).**

| Check | Edward's answer |
|---|---|
| Arcade display readable at a glance | Yes, easily |
| Display colours (green P, orange M, cyan D) match the chips | Yes |
| Tapping the cannon | Feels right |
| A tower's collapse with the 3 px shake | **Too weak** |
| Defensive drones | They guard, but are **hard to read**: he cannot tell when a drone has been hit |
| Full screen from the service row, and back | Both worked |
| Fly-in notice under the top bar | Noticed without looking; place and colour both fine |

**Heard on the iPad's speakers (player impressions).**

| Check | Edward's answer |
|---|---|
| Big explosions against small ones | About the same |
| The hit on the fighter over his own cannon | **No, the cannon covers it** |
| Missing or too quiet | The hit on the fighter, and enemy fire |

The review computed that the biggest explosions might be the quietest on these speakers. He heard them as about equal, so that prediction was too strong, but they are not louder as they should be. The prediction about the hit cue held.

**Decisions (Edward).**
- The cannon's letter on the display stays **P**. This closes that open question from the handoff.
- A tower's collapse throws the picture about **10 px** (his pick from 10, 20, the old 46, or keeping 3).

**Changed in this PR.** `fallShakes` in `src/camera-shake.ts`: the tower's reach goes from 0.008 to 0.028 of the playfield's width (2.9 px to 10.1 px). The hangar goes from 0.005 to 0.0175 (1.8 px to 6.3 px), which keeps its old proportion to the tower; that proportion is the agent's choice, since Edward judged only the tower. Durations are unchanged. The test that capped the tower under 5 px now pins both throws.

**Checks (simulated).** Format, lint, typecheck and the build pass. 718 tests pass; the changed test failed before the new values and passes after. No headless flight and no trace recording were run: the shake is a camera effect outside the simulation, and the traces do not log the camera. No independent review, as a small fix inside one module.

**Not checked.**
- Fly again from the cannon button and from Start after the debrief. Edward did not try it.
- Esc on a keyboard to leave full screen.
- The new 10 px shake on the iPad.

**Carried forward.**
- Sound levels: the fighter's hit cue is inaudible under the cannon and enemy fire is too quiet. Nothing was changed; levels are tuned values and need a proposal. This matters before M2, when a hit costs a life.
- Defensive drones need a visible sign when one is hit. This belongs with M2, where drones become armour shown as pips.

**0.1.0.** Not recommended yet. The roadmap's rule is to recommend it only if the session sent no feel change back, and it sent one (the shake) and one check is unplayed (Fly again). The version stays at 0.0.0 until Edward says otherwise.

**Next question.** Whether the 10 px collapse feels right on the iPad, and whether to raise the hit cue and enemy fire now or with M2.

## 2026-12-25 · Groundwork milestone (M1), piece 0: browser smoke test in CI · PR #138

**What.** `npm run smoke` flies the built game in headless Chromium and fails on a page error or a console error. CI runs it after the build and before the Pages upload, so a flight that throws in the browser no longer reaches the live build. Edward asked for it as M1's first piece (2026-12-25). Nothing under `src/` changed.

**How it flies.** Two flights at 834 × 1112, from `dist` served by Vite's preview server:
1. The Switchyard with the full loadout at render scale 1, for 600 drawn frames.
2. Tune mode at the default render scale, until the frame meter reports, which needs the frame loop to have flown a full second.

Each flight ends by checking that the playfield is still changing, and each has a deadline.

**What testing it taught.** The check for a smoke test is whether it goes red on a real fault, so each version was run against a build with a `throw` placed five seconds into the flight.
- The first version waited for 120 frames. It passed the faulty build: 120 frames is two seconds, still inside the 2.6 s arrival.
- A version that waited 15 s on the page's clock also passed the faulty build. When frames come slowly, Phaser caps the time it hands the game, so headless wall time runs well ahead of game time. This is the same effect the handoff describes as "judge by the game clock".
- Counting frames is a floor on game time (each frame is at least 1/60 s), but 900 frames at the default scale took almost five minutes, because software rendering draws about 7 frames a second at ×3.
- The version kept: 600 frames at render scale 1, where it draws about 31 frames a second (measured: 249 frames in 8 s, against 57 at ×3). It fails the faulty build and passes a clean one in about 30 s.

**Playwright.** It becomes a development dependency, pinned to exactly 1.63.0: Apache-2.0, Microsoft, about 19 MB installed, never shipped. The pin is the version whose Chromium (build 1243) the cloud agent sessions carry with downloads switched off; a newer version would look for a browser that is not there and break `tools/trace` as well. When the sessions' browser changes, bump the pin. The trace tool now resolves the project's copy; its header comment says so.

**Checks (simulated, headless Chromium).**
- Clean build: both flights pass, about 30 s.
- Faulty build (a `throw` in `advance` five seconds into the Switchyard, never committed): the first flight fails with the page error and the command exits 1.
- Format, lint, typecheck and the build pass; 718 tests pass.
- `npm run trace -- record smokecheck input` records without page errors using the project's Playwright.
- CI on the branch is green with the smoke step run (about 40 s more than before). On a scratch branch with the same `throw` committed, CI failed at `npm run smoke` and skipped both uploads.

**Review.** One independent review agent (a smaller model) read the diff and ran the test. No must-fix finding. Two optional ones, both fixed and each checked against a faulty build:
- The frame count was the test's own, not the game's, so a game loop that stopped without throwing would pass. Each flight now takes two pictures of the playfield ten frames apart and fails if they are the same. A build that put Phaser's loop to sleep five seconds in fails with "the playfield stopped changing".
- A page stuck in an endless loop cannot answer, so the test would hang until CI's six-hour limit. Each flight now has a five-minute deadline kept in Node. A build with an endless loop fails at the deadline (checked with the deadline shortened to 45 s). Two first attempts at that faulty build passed, because the minifier removes a loop with no side effects; the loop that was kept increments a field.

**Left behind.** The scratch branch `scratch/smoke-red` is still on GitHub: this session's git proxy refused the delete (HTTP 403). It holds one commit with the deliberate fault and is safe to delete.

**Not done.** `AGENTS.md` should list the new command, but this session's environment refuses edits to that file. The line for Edward to add under Commands is in the PR description.

**Not checked on the iPad.** Nothing to check: no game code changed.

**Next.** Piece 1, one entry point for a hit on the fighter.

**Handoff.** The state after piece 0, Edward's decisions of this session, the unplayed iPad checks and the next steps are in [handoff-2026-12-25-m1.md](handoff-2026-12-25-m1.md).

## 2026-12-25 · M0 follow-up on the iPad: the collapse, Fly again, and the controller's buttons

**Build.** The live build at `f69049c`. Asked as multiple-choice questions; the choices are Edward's.

**Played on the iPad (player impressions).**
- A tower's collapse at about 10 px: **about right**. He judged it in the Lower Valley.
- A hangar's collapse: not judged. He did not know what a hangar is in the game.
- Fly again after the boss's report: **Start works. The cannon button works.**

**An error in the instructions.** The first handoff, and this session after it, sent Edward to the Switchyard to judge a tower's collapse. Towers and hangars are Lower Valley obstacles (`src/valley.ts`); nothing in the Switchyard collapses or shakes the camera. He had flown the valley anyway, so his answers stand, including yesterday's "too weak".

**Found: the controller's buttons are not where the game says.** Edward's Lite 2 has the Super Nintendo layout (B bottom, A right, Y left, X top). After the report, pressing B, A, Y, X in that order, the first to start a new flight was **A**. He fires the cannon with **A** and changes formation with **Y**. So on his iPad:

| The game listens for | Game and README call it | On his Lite 2 it is |
|---|---|---|
| Index 0: cannon, Fly again | B (bottom) | A (right) |
| Index 2: missiles | Y (left) | X (top), by the same pattern; not pressed in a test |
| Index 3: formation | X (top) | Y (left) |
| Index 9: pause, Fly again | Start | Start |

The iPad numbers this controller by its printed letters, not by position. Nothing is broken in the Fly again code. His first report this morning (the cannon button did nothing, X worked) does not fit this; the ordered test is the one relied on.

**What it means for earlier notes.** Every instruction that named B, Y or X to him was naming the wrong button. Yesterday's Defensive check asked him to "press X"; he says he used Y, his usual formation button, so that answer stands.

**Decisions (Edward).**
- **Move the actions**, not the labels: cannon on B (bottom), missiles on Y (left), formation on X (top).
- Do it **with M1 piece 6**.
- **A controller test mode** should exist. His idea. It is now piece 6a, before the action map.
- **0.1.0 waits** until the buttons and their names agree.

**Changed in this PR.** Documentation only: the M1 plan's piece 6 is now 6a (controller test page) and 6b (action map with the actions moved, two layouts, by-position the default so the traces hold), and the handoff says what has been played since.

**Not checked.** Which number B (bottom) and X (top) arrive as on his Lite 2: inferred, not pressed in a test. The controller's `id` and `mapping` strings. The test page exists to answer both.

**Next question.** How the game tells a controller numbered by letters from one numbered by position, once the test page's report is in.

## 2026-12-25 · Groundwork milestone (M1), piece 6a: controller test page · PR #142

**What.** A new page, `controller.html`, shows what the browser on a device reports for the connected controller: its `id` and `mapping` strings, every button number with whether it is down, the stick values, and beside each number the action the game gives it today (cannon 0, missiles 2, formation 3, pause 9, d-pad 12 to 15). A guided pass asks for the bottom, right, left and top face buttons, L, R and Start, one at a time, and records the number each arrives as. **Copy report** copies the result as text. Edward asked for a controller test mode (2026-12-25); piece 6b needs its report.

**Why first.** On his iPad the Lite 2's buttons arrive numbered by their printed letters, not by position (the entry above). Which numbers the bottom and top buttons, L and R arrive as is inferred, and the `id` and `mapping` strings are unknown. This page measures all of it.

**How it is built (implementation choices).**
- `src/pad-report.ts` has no DOM: `padReport` (pressed numbers, axes rounded to two places), the guided pass as a small state (`advancePass`, `skipStep`), and `padReportText`. `src/controller-page.ts` draws it, on the pattern of the timeline page, with its strings together at the top. `vite.config.ts` gains the `controller` input.
- The page picks the controller the way the game does: the first one that is connected.
- A step is answered by the first button to go down after every button has been up, so a button still held from the step before is not taken as the next answer. **Skip this button** covers a button the controller lacks; **Start again** clears the pass.
- The report is always shown in a read-only text box under the button. If the clipboard is refused, that text is selected to copy by hand.
- The pass names buttons by position (bottom, right, left, top), never by letter, because the letters are what is in question.
- Two departures from the plan's sketch, noted in the plan: the report also gives the number of buttons and axes, and a skipped button is recorded as skipped.
- Nothing in the game's own code changed, so no trace was recorded (the plan lists none for this piece).

**Checks (simulated, headless Chromium at 834 × 1112, built page).** With a fake `navigator.getGamepads`:
- No controller: the page says so and how to wake one; the pass says it is waiting.
- A 17-button fake numbered by letters (bottom 1, right 0, left 3, top 2, L 4, R 5, Start 9): the page lists the id, marks each pressed number DOWN, and the pass fills its table with those seven numbers and ends.
- **Copy report** put the expected text on the clipboard. **Start again** then **Skip this button** cleared the table and marked the first row skipped.
- No console message or page error.
- `npm run format:check`, `npm run lint`, `npm run typecheck` and the build pass; 733 tests pass (15 new, in `src/pad-report.test.ts`); `npm run smoke` passes both flights.

**Review.** One independent review agent (a smaller model) read the diff and ran the tests and the build. One must-fix finding, fixed: a controller that went to sleep mid-pass left the step armed, so the press that woke it could be recorded as the button asked for. Losing the controller now makes the pass wait for every button to be up again (`disarmPass`, with a test). Three optional findings: the "let go" prompt now lists the numbers still down, so a button that reads as held all the time is visible; the report box's border is the brighter outline colour, for 3:1 contrast; a test covers two buttons down in one reading. Not taken: clearing the pass when a different controller takes over (one controller is the only case here, and **Start again** covers it).

**Not checked.** Anything on the iPad or with a real controller: whether Safari shows the Lite 2 before a button is pressed, what its `id` and `mapping` read, and whether the clipboard copy works there. No automated accessibility checker was run; the page uses real buttons, table headers and captions, a labelled text box, a visible focus outline and the timeline page's colours, and marks a pressed button with the word DOWN as well as a colour. No screen reader was tried.

**Next.** Edward opens the page on the iPad, does the guided pass and pastes the report. Then piece 6b's open question is settled from it: how the game tells a controller numbered by letters from one numbered by position.

## 2026-12-25 · M1 piece 6a: Edward's controller report from the iPad

**Build.** The live build at `454cb13`, the controller test page, with his 8BitDo Lite 2.

**Measured (the page's report, pasted by Edward).**

| Field | Value |
|---|---|
| id | `Pro Controller Extended Gamepad` |
| mapping | `standard` |
| buttons, axes | 17, 4 |
| bottom | 1 |
| right | 0 |
| left | 3 |
| top | 2 |
| L, R | skipped |
| Start | 9 |

The face buttons are numbered by letters, as the entry of this morning inferred. The `mapping` string is `standard` even so, so only the `id` tells this controller from one numbered by position.

**Observed by Edward.** The shoulder buttons "seem to interact with the web interface". Asked as multiple choice: pressing L or R moved the focus highlight and made Safari go back or change tab, and no row in the live readings turned to DOWN. So on his iPad L and R do not reach the page at all.

**Decision (Edward).** The game chooses the by-letter layout **by the controller's name, automatically**. No saved switch.

**Implementation choice.** The match is on the exact id, not on "Pro Controller" inside a longer one, because only this device and browser has been measured.

**What it changes.** Piece 6b's open question is closed and written into the plan. Piece 8's speed trial was answered as R to hold and L and R to shift; that cannot work on his iPad, so its controls are open again and listed under Still to ask.

**Not checked.** Whether L and R are also taken by Safari during a flight or in full screen. Whether the page showed the controller before a button was pressed. The d-pad's numbers (12 to 15) were not part of the pass; he steers with it in play.

**Changed in this PR.** Documentation only.

**Next.** Piece 1, one entry point for a hit on the fighter. Before piece 8: ask Edward for the speed trial's controls.

## 2026-12-25 · Groundwork milestone (M1), piece 6b: action map, with the face buttons moved · PR #144

**What changes for Edward.** On his Lite 2 on the iPad, the buttons now match the names in the game and the README. His hands relearn three buttons:

| Action | Before | Now |
|---|---|---|
| Cannon, and Fly again | A (right) | **B (bottom)** |
| Missiles | X (top) | **Y (left)** |
| Formation | Y (left) | **X (top)** |
| Pause, and Fly again | Start | Start |

The right button (A) does nothing until the speed trial (piece 8). Other controllers, the keyboard and touch are unchanged.

**Decisions (Edward, multiple choice, this session).**
- Piece 6b goes before piece 1, because 0.1.0 waits on it.
- The speed trial (piece 8) uses the right face button for both modes, in place of L and R: hold to slow, or tap to step through the gears.
- Piece 5c's rule is agreed: up to four chips at once; a fifth takes the place of the lowest and keeps its kind.

**How it is built (implementation choices).** `src/actions.ts` is the one table of buttons and keys. The game asks `padHolds(pad, "cannon")` and no longer names a button number. Numbers go by position; for a controller listed as numbered by letters (exact id `Pro Controller Extended Gamepad`), the bottom and right numbers swap, and the left and top. The steering, the debrief, the keyboard and the controller test page's "game uses it for" column all read this table.

**Checks (simulated, headless Chromium).**
- All 15 traces identical to `main` at `1163e51`. Their fake controller is numbered by position, so they show nothing changed there; they cannot show the move.
- The move itself, flown with a fake controller carrying the Lite 2's id: button 1 (B) fired the cannon and 0 (A) did not; 2 (X) changed formation; 9 paused and resumed; 14 steered left; 3, 4 and 5 changed neither cannon, formation nor pause. In a debrief set up by hand, 1 and 9 followed Fly again and 0 did not. A by-position controller did the same on 0, 3 and 9. No console errors.
- Missiles were not measured in that flight, because salvos also fire by themselves on a lock. The unit tests cover their button in both layouts.
- `format:check`, `lint`, `typecheck` and the build pass; 781 tests pass (48 new); `npm run smoke` passes both flights.

**Review.** One independent review agent (a smaller model) read the diff and ran the tests. No must-fix finding. Two optional ones, both taken: a test now pins every key to its action, and the README says the match is by the reported name, so another controller reporting that name would be treated the same way.

**Recording traces in a cloud session.** The tool runs four at a time, and the first baseline run ran out of memory (8 GB) on the two crossings. Naming the traces works: up to three flights per command, and each crossing alone.

**Not checked on the iPad.** The new buttons in play. That the game sees the same id during a flight as on the test page.

**Next.** Edward flies it. Then piece 1.

## 2026-12-25 · Version 0.1.0, and piece 6b confirmed on the iPad

**Played on the iPad (Edward), build `61d2729`.** He was asked to fly the Switchyard with the cannon on B, missiles on Y and formation on X, then beat the Super Warden and fly again with B. His report: "Everything worked as expected."

**Release (Edward's decision, multiple choice).** 0.1.0 now, ahead of the two unplayed checks. This is the milestone he placed at the end of M0, and the buttons agreeing with their names was the last thing it waited on. `package.json` and the lock file go to 0.1.0; [CHANGELOG.md](../CHANGELOG.md) is new and holds the notes, with the known limits stated.

**Still unplayed.** A hangar's collapse (about 6 px). Edward asked what a hangar looks like and was sent a labelled picture. Esc on a keyboard to leave full screen.

**Checks (simulated).** `main` at `61d2729` was green in CI, smoke test included. Reviews are noted in the entries of the changes they covered; no separate review of the whole release was made. No game code changes in this PR; the version in the build line is the only visible difference.

**Next.** M1 piece 1, one entry point for a hit on the fighter.

## 2026-12-25 · Groundwork milestone (M1), piece 1: one entry point for a hit on the fighter · PR #146

**What.** Shots, terrain, the Reaper's blade and the Super Warden's beam now all go through one function, `strikeFighter(source)` in `src/main.ts`. It counts the hit, takes any score, draws the burst and plays the cue. What a hit costs is decided in `src/fighter-state.ts` (`hitOutcome`), which has no Phaser in it. Nothing plays differently: M2 needs one place to add the life lost, the invulnerable time and the power lost.

**Kept as it was.** Several shots landing in one step still sound one cue, after the last of them. A terrain hit still calls `addScore` when it costs nothing, because that call also settles whether the flight's score counts.

**Checks (simulated, headless Chromium).**
- All 15 traces identical. The baseline was piece 6b's recording; no game code changed between it and this branch.
- The traces log hit counts and score but not cues or bursts, so those were compared separately: four seeded flights with a parked fighter (Lower Valley, Arc Reactor, Crown Gate, Super Warden), `main` against this branch, logging every hit, burst, cue and score change with its frame. All identical: 212 bursts, 202 cues, 20 of the hits on terrain.
- The parked fighter did not bring the boss to half hull, so the beam was not flown. The handler tests now check that the beam and the blade each name themselves.
- `format:check`, `lint`, `typecheck` and the build pass; 786 tests pass (5 new); `npm run smoke` passes both flights.

**Review.** One independent review agent (a smaller model) read the diff and ran the tests. No must-fix finding. One optional, not taken: no unit test holds the calls inside the scene, such as terrain passing `"terrain"`. The traces catch that one through the score; the one-cue rule was only checked by the separate comparison above, so M2, which changes this function, should test it.

**Not checked on the iPad.** Nothing should differ, so no playtest is asked for.

**Version 0.1.0.** Live at `01ae46d`. The tag is not made: the session's git proxy refused the tag push and GitHub releases are not permitted from it. Edward has the link to do it by hand.

**Hangars.** Edward saw the labelled picture and said to keep them as they are for now.

**Next.** Piece 2, split the hit-radius constants.

## 2026-12-25 · Groundwork milestone (M1), piece 2: split the hit-radius constants · PR #147

**What.** `fighterHitRadius` was one 16 px number doing four jobs. It is gone, replaced in `src/fighter-shape.ts` by `fighterShotRadius` (16, enemy shots and missiles), `fighterTerrainRadius` (16, valley buildings) and `fighterPickupReach` (a plain 8). The drones' ram radius in `src/drone-fire.ts` is a plain 32, with a note on where it came from. Every value is what it was, so nothing plays differently. Piece 8 can now trial a smaller shot radius without moving terrain, pickups or the drones.

**Hit-area overlay (`?tune`).** The fighter's circle is drawn twice: terrain in white, then shots in cyan on top. While both are 16 px it looks as before; when piece 8 shrinks the shot circle, both will show.

**Checks (simulated, headless Chromium).**
- All 15 traces identical against a baseline recorded in a clean worktree of `main` at `5ccfc1f`.
- `format:check`, `lint`, `typecheck` and the build pass; 788 tests pass (2 new: the pickup reach is 8, the ram radius is 32). `npm run smoke` passes both flights.
- One Lower Valley flight at 834 × 1112 with `?tune` and hit areas shown: the fighter's circle draws, and the only console messages are the two headless ones already known (audio waiting for a gesture, and a GL note caused by taking the picture).
- `grep -rn "fighterHitRadius" src tools` prints nothing.

**Tooling note.** The first two baseline recordings lost both long crossings to the session's memory limit (13 files of 15). Recording the short traces together and each crossing alone worked. The handoff says how.

**Review.** One independent review agent (a smaller model) read the diff, ran the type check and the four changed test files. No must-fix and no optional finding. It confirmed each value is unchanged, each use has the right new number, and the overlay restores its colour before the drone and ram circles. It did not look at the overlay's picture.

**Not checked on the iPad.** Nothing should differ, so no playtest is asked for.

**Next.** Piece 3, swept enemy shots (defect 12).

## 2026-12-25 · Planned: title screen, menus and attract mode

Edward asked for a title screen with settings and test modes to choose from, and an arcade-style demo (attract mode), as planned work. The review had the title in M3 and an optional attract loop in M6; settings and a test menu were in neither. All of it is now one section of [roadmap.md](roadmap.md), "Title screen, menus and attract mode", with a proposed place in M3 and the questions to ask him then. Documentation only.

**Deployed.** M1 piece 2 (PR #147) is live: the build line on the public page read `945aec0`.

**Next.** Unchanged: M1 piece 3, swept enemy shots (defect 12).

## 2026-12-25 · Groundwork milestone (M1), piece 3: swept enemy shots (defect 12) · PR #149

**What.** An enemy shot now hits if any part of its path in a step touches the fighter's 16 px circle. Before, only the point where it stopped was tested, so a shot could clip the edge between two steps and miss. `shotHitsFighter(from, to, fighter, radius)` and `distanceToSegment` are in `src/enemy-shot.ts`; the scene passes `fighterShotRadius`. The wall test and the drone catch come before it, unchanged. The weapons tool's Defensive preview (`tools/weapons/guard-preview.ts`) calls the same rule and was updated with it; the plan had not listed that caller.

**Traces (simulated).** All 15 identical against a clean worktree of `main` at `4762464`.

**Combat summary (simulated): the weaving fighter takes 18 more hits, 455 against 437 over its 18 flights.** The parked fighter's table, every kill time, every peak and every drone count are the same. The traces do not show it because no shot grazed the fighter in them.

Each hit the old test would have missed in that step was logged in a throwaway copy: 22 of them. In every one the shot *began* the step inside the circle (14.3 to 15.8 px from the centre) and ended it outside (16.2 to 18.3 px). Four would have hit within a few steps anyway, which leaves 18. The cause is the order of a step: shots move, then the fighter steers. The fighter steers onto a shot, and the shot leaves before the next test. They are real contacts, not an effect of the sweep: shots move while the fighter is still, so both positions belong to the same moment. None was a shot crossing the whole circle in one step.

Example: Super Warden, loadout 4. Fighter (225.5, 360.0); shot from (239.2, 364.8), 14.56 px away, to (239.2, 369.0), 16.42 px away.

Parked fighter, before and after:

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
```

Weaving fighter, before:

```text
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

Weaving fighter, after:

```text
Weaving fighter
row           sim s  heavy target  | loadout 1                           | loadout 2                          | loadout 4
                                   | peak  hits  drones  kill s          | peak  hits  drones  kill s         | peak  hits  drones  kill s
Neon Port       120  -             |   11    14       0  -               |    6     3       0  -              |    3     0       2  -
Switchyard       80  patrol Warden |   18    32       0  24.7@0 24.9@0   |   15    26       0  6.7@2-1 9.4@0  |   12    13       0  3.0@3-2 3.8@0
Lower Valley     80  -             |   19    45       0  -               |   18    36       0  -              |    7    11       1  -
Arc Reactor      80  patrol Warden |   29    33       0  30.0@1-0 26.6@0 |   27    46       0  7.0@2-1 9.4@0  |   24    33       0  3.0@4 3.7@0
Crown Gate       80  patrol Warden |   23    46       0  29.5@1-0 33.0@0 |   26    51       0  6.5@2-1 12.0@0 |   23    27       0  2.9@4 3.7@0
Boss          <=240  Super Warden  |   11    25       0  97.3@1-0        |   11    11       0  44.8@2-0       |   10     3       3  17.6@4-3
terrain hits within hits: Lower Valley 20, 17, 6
```

**Other checks (simulated).** `format:check`, `lint`, `typecheck`, the build and the tools build pass; 795 tests pass (7 more than before); `npm run smoke` passes both flights with no page or console errors.

**Not checked on the iPad.** A hit costs nothing until M2, so the only difference to see is an occasional extra burst when grazing a shot.

**Review.** One independent review agent (a smaller model) read the diff and ran the type check and the related tests. No must-fix finding. It confirmed the step order above, including that the arrival and the valley fly-in return before shots move. Two optional findings, neither taken: rounding could lose a hit within about 4e-14 px of the circle's edge, which has no practical effect; and the wall test and drone catch still go first, so a shot that crosses the circle and ends in a wall or a drone in the same step does not count, as before.

**Noted for M2.** The drone catch is still a point test, as planned. Sweep it when drones become armour.

**Next.** M1 piece 4, fighter state and run state.

## 2026-12-25 · Groundwork milestone (M1), piece 4: fighter state and run state · PR #150

**What.** The score, whether it still counts, the flight's counters and the weapon levels are no longer fields of `FlightScene`. They are one plain record, `RunState` in the new `src/run-state.ts`, with the weapon levels in `FighterState` (`src/fighter-state.ts`). Neither module touches Phaser, the page, storage or audio, so M2's lives and M3's restart can keep a run while the scene is rebuilt. The scene takes a run in `init({ run })` and makes a new one when none is given, which is every time today. `scene.score` and `scene.stats` still read as before, for the handlers and the trace tool. No saved keys.

**Note for M3.** Phaser keeps a scene's last start data: `scene.restart()` with nothing passed gives `init` the *previous* data again (`node_modules/phaser/src/scene/Systems.js`, `start`). Once M3 has passed a run, a bare restart would bring the old run back. Always pass one: `scene.restart({ run: newRun() })` for a new flight.

**Checks (simulated, headless Chromium).**
- All 15 traces identical, and the combat summary the same, against a clean worktree of `main` at `3fb714f`.
- The traces do not reach the later demo lessons, the pause panel or the debrief, so those were compared separately, `main` against this branch: 60 s of the demo (three chips collected, the lessons reached), 60 s of the Neon Port from level 1 collecting four chips, the Lower Valley at full loadout, a tuned flight with invulnerable on, and the Super Warden to its debrief. Weapon levels, pods, score, whether it counts, high score in memory and in storage, counters, display, pause panel and debrief text are all identical.
- `format:check`, `lint`, `typecheck` and the build pass; 802 tests pass (7 new); `npm run smoke` passes both flights.

**Not checked on the iPad.** Nothing should differ, so no playtest is asked for.

**Review.** One independent review agent (a smaller model) read the diff and ran the type check and the related tests. No must-fix finding. One optional, taken: a comment in `src/main.ts` still said `create()` replaces the counters. It confirmed that nothing reads the run before `init`, and the restart note above.

**Deployed before this.** Piece 3 (PR #149) is live: Edward accepted the extra grazes, and the build line on the public page read `3fb714f`.

**Next.** M1 piece 5a, pickups module, still one chip.

## 2026-12-25 · Groundwork milestone (M1), piece 5a: pickups module, still one chip · PR #151

**What.** The weapon chips' rules have one home, `src/pickups.ts`: which kind drops next, where a chip starts and which way it drifts, how it falls, when the fighter reaches it, when it is gone, and what collecting it does. They were spread over `src/rules.ts`, `src/restoration.ts`, `src/drones/drone-wing-state.ts` and the scene. `raiseWeapon` in `src/fighter-state.ts` raises a weapon one level, up to level 4. The chip's sprite still holds its position and kind, the scene still applies the effect, and one chip still falls at a time. No saved keys.

**Checks (simulated, headless Chromium).**
- All 15 traces identical, and the combat summary the same, against a clean worktree of `main` at `4d01e5d`.
- The traces barely touch collecting a chip, so that was compared separately with a throwaway script, `main` against this branch: 100 s of the Neon Port at each of four loadouts (new flight, everything full, cannon one short of full, drones already full) with a chip dropped every 250 frames from nine places, including past both edges and either side of the centre, some replaced in the air and some left to fall off the bottom; and 60 s of the demo. The chip's place, kind and drift, the weapon levels, drones, reserves, score, counters, bursts and pickup cues are identical on all 27,600 frames.
- `format:check`, `lint`, `typecheck` and the build pass; 817 tests pass (15 new; the moved ones keep their assertions); `npm run smoke` passes both flights.

**Not checked on the iPad.** Nothing should differ, so no playtest is asked for.

**Review.** One independent review agent (a smaller model) read the diff against the plan. No must-fix finding. Two optional findings about names and types, neither taken: `chipKindOf(...)!` in `src/main.ts` assumes the sprite wears a chip's texture, which it always does; and `src/pickup-chip.ts` has its own `ChipKind` (texture keys), from before this change.

**Next.** M1 piece 5b, the trace tool reads a list of chips.

## 2026-12-25 · Groundwork milestone (M1), piece 5b: trace tool reads a list of chips · PR #152

**What.** The trace tool reads `scene.chips` when the scene has it and `[scene.chip]` until then, so piece 5c can show its change against an unchanged tool. A flight trace keeps its `frame … chip` line for the first chip and adds `chip2`, `chip3` and `chip4` lines only for further chips that are falling. The combat summary takes every chip off the field, not only the first. `src/` is untouched.

**One difference from the plan.** The plan had `chipsOf` as a constant in the tool's module. Both callers run inside the page, where the module's constants do not exist, so it is `window.__chipsOf`, set by the page's setup script (`seedPage`).

**Checks (simulated, headless Chromium).**
- All 15 traces identical, and the combat summary's table the same, old tool against new on `main` at `23e5c06`.
- Today's game never holds several chips, so that path was run against a throwaway build with four, two of them visible. The new tool logged `chip2` and `chip4` on every sampled frame, left out the hidden third, and cleared all of them for the summary. The old tool left the further chips on the field.
- `format:check`, `lint`, `typecheck` and the build pass; 817 tests pass; `npm run smoke` passes both flights.

**Not checked on the iPad.** The game does not change.

**Review.** One independent review agent (a smaller model) read the diff against the plan. No findings.

**Next.** M1 piece 5c, several chips at once. A behaviour change; Edward agreed the rule on 2026-12-25.

## 2026-12-25 · Groundwork milestone (M1), piece 5c: up to four chips at once · PR #153

**What.** Up to four weapon chips can fall at once, by the rule Edward agreed. Each drop takes the next kind in the cycle and counts the chips already falling as collected, so two falling chips do not offer the same last level. A fifth drop takes the place of the lowest chip and keeps its kind. `nextChip` in `src/pickups.ts` holds the rule; the scene keeps four sprites (`chips`), and `scene.chip` still names the first for the trace tool. No saved keys.

**What it changes in play today: almost nothing.** Edward said he has never seen more than one chip drop, and the game bears him out. Only the cargo carrier drops chips, once in each 10 s pass, and a chip is on screen for 4.1 s at most. Measured in the running scene:

| First carrier downed | Next carrier downed | Two chips on screen together |
|---|---|---|
| As its hull leaves the screen (6.75 s into its pass) | As its hull enters (0.03 s into the next) | 0.83 s |
| As its centre leaves (6.35 s) | As its centre enters (0.43 s) | 0.03 s |
| 30 px before its centre leaves (5.87 s) | 30 px after its centre enters (0.93 s) | never |

A simulated flight of the whole route, firing all the way, had 38 drops and never two chips at once. Three or four at once cannot happen until something else drops chips. The plan said "rare" and asked for an iPad flight to see two; both are corrected there.

**One limit of the rule.** When the chips already falling cover every level still missing, the next drop just follows the cycle. If that one is collected first it takes the level, and the earlier chip of its kind may then give only its 50 points. It needs at least two chips on screen, so it cannot matter yet.

**Checks (simulated, headless Chromium).**
- All 15 traces identical, and the combat summary's table the same, against a clean worktree of `main` at `4a5613e`. No trace has two chips at once, so no new baseline is needed.
- Scripted single drops compared with `main`, as in piece 5a: 27,600 frames identical. With the carrier's own drops left in, the first difference is the frame where a carrier went down while a chip was still falling: `main` moved that chip back up to the new place, and now both fall.
- Scripted several drops: four fall as cannon, missile, drone, cannon; a fifth replaces the lowest and leaves the cycle index alone; two reached on one step each raise their own weapon; all leave at the bottom. A picture of four on screen was checked by eye.
- `format:check`, `lint`, `typecheck` and the build pass; 820 tests pass (3 more than before); `npm run smoke` passes both flights.

**Not checked on the iPad.** Ordinary play should look the same, so no playtest is asked for.

**Review.** One independent review agent (a smaller model) read the diff against the plan. No must-fix finding. Two comments it called inexact are reworded. Which sprite `dropChip` picks has no unit test, because the scene has none; the scripted drops above cover it.

**Found, not fixed.** The Lower Valley's fly-in hides falling chips but does not clear `pickupInk` (`beginValleyFlyIn` in `src/main.ts`), so a chip falling as it starts leaves its outline still on screen until the fly-in ends. Read from the code, not seen in play. It was there before this change and is cosmetic. Likely fix: `this.pickupInk.clear()` beside `enemyMissileInk.clear()`.

**Next question.** What should make several chips fall: more carriers in a pass, other enemies dropping chips, or a hit that spills a weapon level (M2)? Then M1 piece 7, one save module.

## 2026-12-25 · Groundwork milestone (M1), piece 7: one save module · PR #154

**What.** Everything the game saves in the browser goes through `src/save.ts` (new): the three key names and safe calls to read, write and remove. They were spread over five files, each with its own handling of blocked storage. The names stay as they are, by Edward's answer, so nothing is migrated and nothing saved is lost: `surrender.highScore.v1`, `shmup.tuning`, `shmup.muted`. M2 and M3 add theirs there as `surrender.<name>.v1`. The design tools under `tools/` keep their own keys, as the plan says.

**Checks (simulated, headless Chromium).**
- All 15 traces identical, and the combat summary's table the same, against a clean worktree of `main` at `15d9991`.
- The traces do not touch saving, so it was compared with `main` separately, through the page's own controls: load, sound button, cannon slider, Reset to defaults, a new high score, reload, and the timeline page. Each ran with values saved before, nothing saved and malformed values, and each of those with storage open, refused outright and refusing every call. What was stored, what was read back and the messages shown are identical in all nine, with no page errors.
- `format:check`, `lint`, `typecheck` and the build pass; 827 tests pass (7 new; `high-score.test.ts` and `tune-panel.test.ts` untouched); `npm run smoke` passes both flights. The key names are pinned by a test.

**Not checked on the iPad.** Nothing should differ, so no playtest is asked for. If the high score, the sound setting or tuned values were ever missing after this build, look here first.

**Review.** One independent review agent (a smaller model) read the diff against the plan. No must-fix finding. Its one suggestion is taken: a test for a browser that refuses local storage outright.

**Next.** M1 piece 8, the fairness trials in the Tune panel. It ends with a trial by Edward on the iPad.

## 2026-12-25 · Groundwork milestone (M1), piece 8: fairness trials in the Tune panel · PR #155

**What.** Tune mode has a folded **Fighter** section under **Your fighter**: how near an enemy shot must pass to hit (16 px today, down to 2), and a speed control that is off, three gears or hold to slow. Gears step 210, 280, 140 px/s on each tap of A (right face button) or E, and the display names the gear for a second. Hold to slow flies at 50% while A or Shift is held. The sliders apply at once. The rules are `src/fighter-tuning.ts` and `src/speed-control.ts`. Valley buildings keep their own 16 px. Nothing is chosen here: that is M2's, by Edward's feel.

**Saved key.** A `fighter` object inside the `shmup.tuning` JSON. Tuning saved before this loads with the defaults.

**Small differences from the plan.** E changes gear on the key press itself, as C does for the formation, so a tap shorter than a frame still counts. Outside tune mode, Shift and E now count as game keys: they do nothing to the flight, but pressing one brings up the keyboard hint. The controller test page names the right face button's two trial actions.

**Checks (simulated, headless Chromium).**
- All 15 traces identical, and the combat summary's table the same, against a clean worktree of `main` at `ae56a29`.
- Speeds measured in the running scene, with the Lite 2's name and with a controller numbered by position: off 210 with A up or held; hold to slow 210, 105, 210; gears 210, 280, 140, 210. The same by E and Shift. A tap while paused, or in the demo, changes nothing. With trial values saved, a link without `?tune` still flies 210.
- The shot circle in "Show hit areas" is 16, then 8 with the slider at 8, and the terrain circle stays 16. Reset to defaults restores it all. Panel and notice checked by eye.
- Hits taken in 60 s by a scripted fighter, cannon off, by hit radius:

| Fighter | 16 px | 12 px | 8 px | 4 px |
|---|---|---|---|---|
| Parked, Neon Port | 24 | 24 | 23 | 23 |
| Weaving, Neon Port | 0 | 0 | 0 | 0 |
| Weaving, Switchyard | 12 | 9 | 6 | 1 |
| Weaving, Crown Gate | 25 | 20 | 17 | 9 |
| Weaving at half speed, Switchyard | 15 | 10 | 7 | 5 |
| Weaving at half speed, Crown Gate | 36 | 25 | 19 | 13 |

A smaller radius rewards moving and does nothing for standing still, because most fire is aimed at the fighter's centre. So the trial belongs in the Switchyard and Crown Gate, not Neon Port, and the plan's check is corrected. The weave does not look at the shots, so its slow rows say nothing about how slow helps a player who does.
- `format:check`, `lint`, `typecheck` and the build pass; 844 tests pass (17 more than before); `npm run smoke` passes both flights.

**Not checked on the iPad.** All of it: how the radius feels, both speed controls, and whether A reaches the game cleanly while held.

**Review.** One independent review agent (a smaller model) read the diff against the plan. No must-fix finding. Taken: the gear used to survive switching the trial off and on, so gears could start fast with no notice; now they start in the middle. This line is in `update()`, which the traces do not run, and was checked in the running scene. The README's keyboard row names the new keys. Not taken: unit tests for the scene's own wiring, because the scene has none; the headless run above covers it.

**Next.** Edward's trial, and his frame-meter reading in Neon Port on the build as it is. Then M1 piece 9, the fixed step.

## 2026-12-25 · M1 piece 8: Edward's first trial, and the speed level on screen · PR #156

**Played on the iPad (Edward, build `36cb24a`).** Flight 1, Switchyard, hit radius at 16 px and then 8. His words: "16 is fine. We need to show the speed level on the screen." So the fighter's hit radius stays at 16 px. He also said the Fighter section of the Tune panel worked as expected (a bare "Yes", taken as the answer to that question). Gears and hold to slow are not yet reported on.

**What.** While the gears trial is on, the gear in use stays at the bottom right of the playfield (`SPEED 2`), in the score's colours. The one-second `SPEED 2 OF 3` after a change stays too. The place is the agent's choice: the weapon levels are bottom left, the formation strip is bottom centre, and this corner was empty. Hold to slow shows nothing, because holding the button is its own sign (assumption).

**Checks (simulated, headless Chromium).** In the running scene the corner reads 2, then 3, 1, 2 as A is tapped, and stays after the notice goes. With hold to slow, in the demo and without `?tune` it is absent. Checked by eye in the Switchyard. `format:check`, `lint`, `typecheck` and the build pass; 845 tests pass (1 more); `npm run smoke` passes both flights. The traces were not recorded again: only the display, drawn in `update()`, changes, and only in the gears trial. No review agent, for the same reason.

**Next.** Edward's verdict on gears and on hold to slow, then his frame-meter reading in Neon Port. Then M1 piece 9.

## 2026-12-25 · M1 piece 8: gears trial, chevrons for the speed, a faster low gear · PR #157

**Played on the iPad (Edward, build `83f89ca`).** Flight 2, Switchyard, gears on A: "Useful, I changed gear often". Of the speeds, low (140 px/s) is too slow; he did not mark the high one as too fast. The speed level on screen: "I would use something other than a number. Maybe 1-3 Chevrons?"

**What.** The speed is now one, two or three chevrons after the word SPEED, both at the bottom right and in the one-second line after a change. The line keeps its place, so only the chevrons change. The low gear's default goes from 140 to 170 px/s: about four fifths of the middle speed rather than two thirds. 170 is the agent's proposal, for him to judge. His iPad has 140 saved with his other tuned values, so he has to move the slider once.

**Checks (simulated, headless Chromium).** In the running scene, tapping A gives 280 px/s with three chevrons, 170 with one and 210 with two, in both places. Checked by eye in the Switchyard. `format:check`, `lint`, `typecheck` and the build pass; 845 tests pass; `npm run smoke` passes both flights. The traces were not recorded again and no review agent was used: only the gears trial's display and one of its defaults change.

**Next.** Edward's word on 170, and on hold to slow. Then his frame-meter reading in Neon Port and M1 piece 9.

## 2026-12-25 · Playtest notes: drone beams and enemy fire, destroyed projectiles, the Switchyard bridge · PR #158

**Edward's notes (after flying build `83f89ca`).** "1. Drone beams should only destroy projectiles in defensive mode. 2. The small black bars we fly under in the Switchyard feel like a bug, not architecture. I would make these larger, as wide as the screen, and maybe translucent. 3. Projectiles should show something when destroyed. If they are an energy weapon, show a phosphor sphere reaction. If they are missiles, show a small explosion that is carried by their momentum."

**What.**
1. Beams from the other five formations pass through enemy fire. Drones still catch a shot that touches them, at the cost of a hit, in every formation.
2. The bars were the signal gantry: a strip 6 units deep that stopped short of the screen's edges. It is now a railway bridge 36 deep, past both edges, with a truss, two girders and the lamps on it. The deck is 40% opaque, so the fighter and enemy fire show through.
3. `src/shot-end.ts` (new). An energy shot leaves a sphere for 0.45 s; a missile leaves an explosion for 0.55 s that slows as it drifts, 36 px at most. Teal, not the shot's magenta, so a sphere does not read as a live shot. It shows for enemy fire that is shot down, caught by a drone, stopped by a building (no drift) or lands on the fighter, for what is left when the Super Warden falls, and for the fighter's own missiles when they hit or burn out. The fighter's cannon bolts and drone beams leave nothing new: at their rate the spheres would hide the target (the agent's choice).

**What it does to play (measured, simulated).** Drones outside Defensive no longer shield the fighter. Hits taken by the combat summary's weaving fighter with everything at level 4, in Ahead:

| District | Before | After |
|---|---|---|
| Neon Port | 0 | 4 |
| Switchyard | 13 | 18 |
| Lower Valley | 11 | 15 |
| Arc Reactor | 33 | 38 |
| Crown Gate | 27 | 41 |
| Super Warden | 3 | 3 |

M2's durability tuning should start from the new numbers.

**Checks (simulated, headless Chromium).**
- Traces against a clean worktree of `main` at `cb2e330`: both input traces identical. The other 13 list one more Graphics object, the new effect's ink. Setting that line aside, `flight-boss-free`, `flight-port-free` and `lock-port` are identical, and each of the other ten first differs where an enemy shot is still flying that a beam destroyed before.
- By eye in the Switchyard: the bridge with the fighter at the left, middle and right, and both effects frame by frame. In the running scene the effects hold still while paused and finish after the field is cleared.
- `format:check`, `lint`, `typecheck` and the build pass; 858 tests pass (13 more); `npm run smoke` passes both flights.

**Not checked on the iPad.** The look of all three, and the frame rate with many effects at once (32 at most). This should be in place before his frame-meter reading for piece 9.

**Left alone.** Neon Port's crane and Crown Gate's arch are built the same way as the old gantry; he named only the Switchyard. The published weapons tool page shows neither the effects nor the new rule until it is rebuilt.

**Review.** One independent review agent (a smaller model). No must-fix finding. Taken: the fighter's missiles reach 700 px/s, so their explosions would have slid about 130 px past the target; the drift now stops at 36 px, which an enemy missile rarely reaches. The README says whose energy shots leave a sphere. Not taken: tests for the scene's own wiring, because the scene has none. Noted, not fixed: if a beam fells the Super Warden in the same step as an older Defensive beam meets a shot, that shot can count and show twice; the stale list was there before.

**Next.** Edward's look at these, then hold to slow and the 170 px/s low gear, then the frame-meter reading.

## 2026-12-25 · Playtest answers: a higher, solid Switchyard bridge, and enemy missiles' explosions drift further · PR #159

**Played on the iPad (Edward, build `26facc0`).**
- Bridge: "Too translucent. They also don't appear to be higher than the rest of the level. They should scroll by faster."
- Destroyed projectiles: the explosions need changing. Asked how, he chose "Drift further with the missile", for enemy missiles. He did not mark the spheres.
- Drone beams sparing enemy fire outside Defensive: "Better, Defensive has a purpose".
- Low gear at 170 px/s: "About right".

**What.**
- The bridge stands at 190 units instead of 40, so perspective sweeps it past at about 1.9 times the ground's speed on screen (it was 1.1), and it casts a shadow on the street. Its girders and sleepers are solid; the gaps between sleepers are open, so the fighter shows through from below.
- Enemy fire is now drawn above overhead scenery everywhere. The faster bridge moves at 73 to 135 px/s down the screen and the curtain missiles at 118, so one could otherwise have ridden hidden under it. The same holds for Neon Port's crane and Crown Gate's arch.
- An enemy missile's explosion lasts 0.8 s (was 0.55) and drifts about 60 px for a curtain missile and 110 for a frigate's (both were 36 at most). The fighter's own missiles are unchanged.

**Checks (simulated, headless Chromium).** Four traces (`input`, `flight-yard-ahead`, `flight-valley-free`, `flight-boss-ahead`) identical to `main` at `26facc0`: only drawing changes. The bridge checked by eye crossing the screen with the fighter at three places, and the explosions over 0.7 s. `format:check`, `lint`, `typecheck` and the build pass; 858 tests pass; `npm run smoke` passes both flights. No review agent: nothing but drawing changes.

**Next.** Edward's look at the bridge and the drift. Then hold to slow, and his frame-meter reading in Neon Port, which piece 9 waits for.

## 2026-12-26 · M1 piece 8 closed: gears chosen, bridge and explosions kept

**Played on the iPad (Edward, build `3a36875`).** Speed control: he prefers **gears** to hold to slow. Switchyard bridge: "Yes, keep it". Enemy missiles' explosions drift the way he had in mind: "Yes".

**So M2 inherits:** hit radius 16 px; gears on A at 170, 210 and 280 px/s, with the chevrons; no hold to slow. Gears stay a tune-mode trial until M2 adopts them, as the plan says. M2 also has to settle a touch control for gears (one-finger play has no spare control) and remove the hold-to-slow trial.

**Next.** Edward's frame-meter reading in Neon Port, then piece 9. The new [handoff](handoff-2026-12-26-m1.md) has the steps.

## 2026-12-26 · Taller cranes in Neon Port · PR #161

**Edward's note.** "The cranes in the first section should look taller and speed by at the same rate of 1.9x."

**What.** The cranes stand at 190 units instead of 70, the Switchyard bridge's height (`highOverhead` in `src/scenery.ts` now sets both), so they pass at the same 1.9 times the ground's speed. The boom is two solid girders with open bracing instead of one dark slab, its tower reaches it, the container hangs below it, and it casts a shadow on the water.

**Checks (simulated, headless Chromium).** `flight-port-ahead` identical to `main` at `9e60797`: only scenery drawing changes. A crane checked by eye all the way down the screen. `format:check`, `lint`, `typecheck` and the build pass; 859 tests pass (1 more); `npm run smoke` passes both flights. No review agent: one module's drawing.

**Left alone.** Crown Gate's arch still stands at 60 units and passes at close to the ground's speed.

**Next.** Unchanged: Edward's frame-meter reading in Neon Port, on this build, then piece 9.

## 2026-12-26 · Patrol Wardens: 150 hit points · PR #162

**Edward's request.** "Increase the hit points of the patrol wardens 50%." They go from 100 to 150. The hull still cracks at 24%, now 36 hit points, and the Warden still quickens evenly as its bar empties. The Tune panel's slider now reaches 300 (it stopped at 200), so there is room above the new default. The Super Warden is unchanged.

**What it does (measured, simulated).** Seconds from arrival to destruction for the two Wardens of each district, from the combat summary's weaving fighter in Ahead. Before is commit `14e0e31`; only scenery and explosion drawing changed between it and this.

| District | Level 1 | Level 2 | Level 4 |
|---|---|---|---|
| Switchyard, before | 24.7, 24.9 | 8.5, 9.4 | 3.0, 3.8 |
| Switchyard, after | 37.9, over 36.0 | 15.0, 15.3 | 5.3, 6.3 |
| Arc Reactor, before | 30.1, 26.6 | 9.0, 9.4 | 3.0, 3.7 |
| Arc Reactor, after | 40.8, no second | 15.3, 15.8 | 4.0, 6.2 |
| Crown Gate, before | 29.5, 33.0 | 8.9, 12.0 | 3.0, 3.7 |
| Crown Gate, after | 40.8, no second | 15.1, 21.4 | 4.4, 6.2 |

**Side effect.** The second Warden is due 40 s after the first and is skipped if the first is still flying. With everything at level 1, the first now lasts 40.8 s in the Arc Reactor and Crown Gate, so the second does not come. From level 2 up both come. Not changed; it is a question for M2.

**Checks (simulated).** `format:check`, `lint`, `typecheck` and the build pass; 859 tests pass; `npm run smoke` passes both flights. The test against the old patrol now names the 100 hit points it was written for. No review agent: one value and its slider's range.

**On his iPad.** His saved tuning holds the old 100, so a link with `?tune` keeps it until he moves the slider (Enemy behavior, Warden patrol, Hit points) and restarts. A link without `?tune` flies 150.

**Next.** Unchanged: his frame-meter reading in Neon Port, then piece 9.

## 2026-12-26 · Warden hangar, the Super Warden's hit points, and beams under bridges · PR #163

**Edward's notes.** "Make sure that the superwarden's hit points are visible on the screen. I was not able to see them last time I ran it. Also, the drone beams seem to pass over the things we fly under. Have the patrol wardens come out of a ground-based hangar with 2 doors that open up in the center." Then: "Consider moving the boss warden down below the score overlay at the top."

**What.**
1. **Hit points.** The Super Warden's bar was drawn all along, but 10 px from the top, behind the arcade display's band. It now sits just under the band, 7 px tall with a light edge.
2. **Super Warden lower.** Its middle goes from 110 to 140 px, so the whole hull clears the score and the bar.
3. **Beams.** Drone beams were drawn over overhead scenery. They now pass under it, and so does the cannon's muzzle flash, which had the same fault.
4. **Hangar.** `src/patrol-hangar.ts` (new). A hangar scrolls in with the street at the start of each Warden pass. Its lamps flash from 2 s, its two doors part from the middle from 3 to 4 s, and the Warden lifts off at 4 s, when it used to appear. It climbs to its patrol in 1.5 s, growing from 58% to full size, and holds fire until then as before. It can be hit as it climbs, with a hit area that grows with it. The doors shut behind it. If the Warden before is still flying at 3 s, the doors stay shut and no second one comes: the old rule, decided one second earlier.
5. **Clear sky.** Railway bridges and Crown Gate's arches are left out where they would pass over a launch.

The hangar and the city now share one camera formula, `streetView` in `src/scenery.ts`, so the hangar stays fixed to the ground.

**What it does to play (measured, simulated; combat summary's weaving fighter).** Patrol Warden fights last about as long as before (within 2.5 s). The Super Warden is 30 px nearer: 33 hits taken at level 1 (25 before), 13 at level 2 (12), 4 at level 4 (3), and it falls in about the same time.

**Checks (simulated, headless Chromium).** By eye: the hangar in all three districts from arrival to doors shut, the Super Warden at full and at 30% hit points, a beam crossing a bridge. `format:check`, `lint`, `typecheck` and the build pass; 869 tests pass (10 more); `npm run smoke` passes both flights. The old patrol test now compares the path only once the Warden is on its patrol, because the entry is new.

**On his iPad.** In tune mode his saved values keep the Super Warden at 110 px and the patrol Wardens at 100 hit points until he resets or moves those sliders. A link without `?tune` flies the new ones.

**Review.** One independent review agent (a smaller model). One must-fix finding, taken: whether a bridge is left out was first decided from the hangar's clock, so a bridge already in view could vanish as a hangar's pass began. It now depends only on the block's fixed route time. Checked in the running scene for 55 s each from the Switchyard and Crown Gate: no overhead piece appears or vanishes in view, none covers a launch, and each district launches two Wardens (the first shot down in time). Not taken: unit tests for the scene's wiring, because the scene has none; and `?backgrounds=old`, whose line-drawn girders can still cross a launch.

**Next.** Edward's look at these. Then his frame-meter reading in Neon Port, and piece 9.

## 2026-12-26 · The Warden waits in shadow, and the others clear its hangar · PR #164

**Edward's notes.** "Show the warden inside the hangar in shadow. Then have it rise up out of the shadows." And: "As the hangar doors open, let the enemies on the screen immediately start to evade the hangar area."

**What.**
- As the doors part (3 to 4 s into the pass) the Warden is seen parked in the bay at 30% of its colours. At 4 s it lifts off from there and brightens to full colour before its climb ends. Its health bar fades in with it. While it waits it is only a picture: nothing can lock or hit it.
- The other enemies fear the Warden from the moment the doors part, a second earlier than before: they are pushed out of the 110 px circle around the bay over 0.4 s, and hold fire within 160 px, by the rules they already follow while it flies.
- The bay's floor used to spill over the hangar's front lip. It now stays inside the opening.

**Checks (simulated, headless Chromium).** Enemies within 100 px of the bay, half a second after the doors start to part: none in all three districts (6, 7 and 5 without the change), and no ship jumps (the largest step in one frame is 9 px, as before). The launch checked by eye frame by frame in the Switchyard and Crown Gate. `format:check`, `lint`, `typecheck` and the build pass; 871 tests pass (2 more); `npm run smoke` passes both flights.

**Review.** One independent review agent (a smaller model). One must-fix finding, taken: in the one step where the Warden takes over from its picture, nothing was feared, which could jolt nearby enemies about 5 px. The fear now holds through that step, checked in the running scene. Noted, not changed: a hit flash is dimmed too while the Warden is still in shadow.

**Next.** Unchanged: Edward's look at the hangar and the Super Warden, his frame-meter reading in Neon Port, then piece 9.

## 2026-12-26 · Gears in every flight, and Crown Gate's gate raised · PR #165

**Edward.** On the hangar (build `4c828c2`): "It looks great." Then: "I think there are a couple things we fly under in the last section that need adjustment like the cranes", and "I need the speed modes to be enabled and shown on screen."

**What.**
- **Gears in normal play.** They were a tune-mode trial that M2 was to adopt; he asked for them now. Each flight starts in the middle speed (210 px/s), and the chevrons show at the bottom right from the start. A changes speed on the controller, E on a keyboard, and a new **A** button on the touch deck. The demo keeps its one speed. The Tune panel can still switch gears off or try hold to slow.
- **Crown Gate.** The only thing that passes overhead there was the gate, a thin bar 60 units up that stopped short of the edges and came by about every 12 s. It now stands at 190 units like the bridge and the cranes, so it passes at about 1.9 times the ground's speed, and it crosses the whole screen: two battlemented walls, open ribs between them, a crest and a shadow. The Arc Reactor has nothing overhead.

**Checks (simulated, headless Chromium).** In a plain flight: chevrons 2, then 3, 1 and 2 by the deck's button, the controller and the keyboard; 170 px/s measured in the low gear; nothing in the demo. The deck by eye at 834 and 390 px wide; on a phone the four buttons pair up. The gate by eye crossing the screen. Traces `input-demo` and `flight-boss-free` identical to `main` at `4c828c2`. `input` first differs only in where its mouse drag starts on the page, because the deck is a line taller once a key is used. `format:check`, `lint`, `typecheck` and the build pass; 876 tests pass (5 more).

**On his iPad.** A speed control saved while gears were a trial is left behind: the slider now saves as `speedMode` inside `shmup.tuning`, so tune mode flies gears too. His other saved values stay.

**Review.** One independent review agent (a smaller model). One must-fix finding, taken: the touch deck's A did nothing while another finger held the steer pad, because browsers send no click for a second finger. It now acts as the finger lands. X had the same fault from before and is fixed with it. Also taken: the saved speed control above.

**Next.** Unchanged: his frame-meter reading in Neon Port, then piece 9.

## 2026-12-26 · M1 piece 9: a fixed 1/60 s step · PR #166

**Edward's reading before the change** (iPad, Neon Port, build `ccd93d2`, pasted from Copy values):

```
Surrender tuning, build ccd93d2
Changed: none
Slow moments (a frame of 34 ms or more): none
```

He did not give the worst second's fps. Also from him, the same day, about that build: "the look great", taken to mean the Crown Gate gate and the speed chevrons.

**What.** The game now advances only in steps of exactly 1/60 s, the length the traces use, so the traces check what is played. Before, a frame's time was cut into pieces of any length up to 50 ms. `fixedSteps` in `src/rules.ts` replaces `simSlices`: it says how many steps a frame runs and carries the rest. A frame within 1 ms of a whole step counts as whole, so frame times rounded to a millisecond still give one step a frame. At most nine steps (150 ms) run in one frame, as before.

**Checks (simulated, headless Chromium).** All 15 traces and the combat summary identical to `main` at `ccd93d2`. The running scene over 20 s at each rate:

| Frames | Steps in each frame | Game time against real time | Processor time a frame, before and after |
|---|---|---|---|
| 60 fps, exact or rounded to 16 and 17 ms | 1 | 0 ms | 0.8 to 0.9 ms, 0.8 ms |
| 120 Hz | 0, 1 in turn | 8 ms behind | 0.7 ms, 0.6 ms |
| 40 fps | 1, 2 in turn | 0 ms | 0.9 ms, 0.9 ms |
| 30 fps | 2 | 0 ms | 0.9 ms, 1.0 ms |

No frame advanced by a part of a step. The processor times are this machine's, without the graphics chip, so they say nothing about the iPad. `format:check`, `lint`, `typecheck` and the build pass; 881 tests pass (5 more); `npm run smoke` passes both flights.

**Known effect.** On a screen that refreshes 120 times a second, the game moves on every other refresh. Before, it moved on each one.

**Review.** One independent review agent (a smaller model). No must-fix finding. It measured what the 1 ms allowance costs: at a steady rate near 60 but not on it, the game locks to one step a frame and so runs off the clock (57 fps, 5.0% slow; 59.94, 0.1% slow; 61, 1.7% fast). Kept as the plan has it: a 60 or 120 Hz screen has no such drift, dropped frames are still made up, and carrying the difference instead would show as a doubled or missing step now and then. If a reading ever shows a steady rate in the high fifties, carry the signed remainder.

**Next.** Edward flies the same link and gives a verdict and a second reading. It stays if it feels right and is no slower; otherwise this one PR is reverted. Nothing is built on it until then.

## 2026-12-26 · M1 closed: the fixed step stays

**Edward's verdict** (iPad, Neon Port, build `74a90e6`): "Same or smoother, keep it". He did not check the slow moments, so there is **no second frame reading**. M1's exit check asks for one. It is the only part not met, and his verdict on how it feels is the deciding one, so M1 is treated as done. If he passes on a Copy values text from any later flight in Neon Port, log it against the reading on `ccd93d2` (no frame of 34 ms or more).

**M1's exit check.**

| Check | State |
|---|---|
| Traces identical for every piece except where play was meant to change | Met; the differences are in each entry |
| The step's own unit test | Met (`src/rules.test.ts`) |
| Reading before and after, with a verdict | Before: yes. Verdict: keep. After: not taken |
| Smoke test in CI before every deploy | Met (piece 0) |
| Roadmap phase 4's two scene checks as unit tests | See the entries for the earlier M1 pieces |
| Hit radius and both speed controls tried | Met; 16 px and gears, already in play |

**Next.** A written plan for M2 in `agents/`, for Edward to see before any M2 code.

## 2026-12-26 · M2: Edward's four answers, and the written plan · PR #168

**Edward's answers** (question tool, before the plan was written):

| Question | His answer |
|---|---|
| Weapon power lost with a life | One level each from cannon and missiles; drones stay |
| Flying into an enemy ship | Costs a life, for every enemy; small enemies are destroyed by it; scripted fly-ins exempt |
| A panic move | "Automatic shield": no button. A hit while a reserve drone is banked spends it instead of a life, and the blast clears enemy shots. This was not the recommended option, which was a pulse on a button |
| Reserve drones banked | Up to 5. Not the recommended 3 |

**What.** [m2-plan.md](m2-plan.md): twelve pieces, from measuring his hits by district to a tuning pass. Twelve smaller rules and numbers in it are the agent's proposals, listed at its top for him to change. Piece 10 (sound levels) is an outline only and says so. No game code changes.

**Next.** Edward reads the plan and says go, or changes it. Then piece 0.

## 2026-12-26 · M2 piece 0: hits by district; and his answers on the plan · PR #169

**Edward's answers on the plan** (question tool):

| Question | His answer |
|---|---|
| Where Fly again restarts after GAME OVER | "I think we should allow continues. By default, unlimited. Options screen would let us change that" |
| Terrain | A life, like any hit |
| Extra lives | 30,000, then every 50,000 |
| Start piece 0 | Yes |

The plan now has continues in piece 6 (restart at the district where the run ended; what is kept is the agent's proposal P8a), with a Tune slider standing in for the options screen until M3.

**What.** Each hit on the fighter is also counted under the stage title showing at the time. The debrief and the pause panel list them as HITS BY DISTRICT, in route order, leaving out districts with none.

**Why.** Nobody knows how many hits Edward takes in a normal flight. Lives, safe time and shot speed are set against that number.

**Checks.** Format, lint, typecheck, 882 unit tests, build and smoke pass. Three traces compared with `main` (`flight-yard-ahead`, `flight-valley-free`, `flight-boss-free`): identical; the other twelve were not run, as the change only adds a counter. Simulated (headless Chromium, 834×1112, Crown Gate link, fighter parked): the pause panel listed `Crown Gate 119` and `SUPER WARDEN 1`. The debrief uses the same lines (unit test); the debrief panel itself was not opened in the running scene. No review agent: a counter and its display.

**Next.** Edward flies one full flight as he normally would and reports the list. Then piece 1.

## 2026-12-26 · M2 piece 1: the survival rules · PR #170

**What.** New `src/survival.ts`: `survivalRules`, `takeHit`, `stepSafety`, `isSafe`, `surplusBonus`, `extendsWon`. `FighterState` gains `safeSeconds`; `RunState` gains `lives`, `nextExtend` and `surplusChips`. `HitSource` moves there and gains `"hull"`. Nothing in the scene calls any of it yet, so play is unchanged.

**Plan correction.** The plan's test line said a jump to 130,000 wins three lives. From the starting three lives it wins two, because five is the most. The plan and the tests now say both cases.

**Checks.** Format, lint, typecheck, 897 unit tests (15 new in `src/survival.test.ts`), build and smoke pass. `grep survival src/main.ts` prints nothing. Three traces compared with `main` (`flight-yard-ahead`, `flight-valley-free`, `flight-boss-free`): identical; the other twelve not run. No review agent: nothing calls the new code.

**Next.** Piece 2 (hits cost). It waits for Edward's hits by district from his full flight on `698ffee`, as the plan's first risk says.

## 2026-12-26 · The SN30 Pro in Chrome on a Mac · PR #171

**Edward's report.** "I can't get my controller working in Surrender on Chrome/Mac", "using SN30Pro", then, once the controller test saw it:

```
id: 8Bitdo SN30 Pro (Vendor: 2dc8 Product: 6101)
mapping: (empty)
buttons: 16, axes: 10
bottom: 1  right: 0  left: 4  top: 3  L: 6  R: 7  Start: 11
```

**Cause.** With no mapping, the browser passes the controller's own numbers through, and the game read them as standard positions: cannon on the right button, missiles on a button that does not exist on the face, Start on R2's number, and no d-pad.

**What.** `src/actions.ts` gains a third layout, `sn30Mac`, matched by that exact id: bottom 1, right 0, left 4, top 3, Start 11 (measured). Its d-pad is read from axis 9 as a hat, eight values from -1 (up) clockwise in steps of 2/7. **The hat is not measured**: his report has no d-pad reading, and this is how Chrome usually reports one. If the d-pad does not steer, the left stick still does; ask him for the axes line of the controller test while holding up.

**Standing.** AGENTS.md still says the SN30 Pro is not a test controller, and the iPad with the Lite 2 is the only hardware test. This is a convenience for his Mac, not a new target.

**Checks.** Format, lint, typecheck, 925 unit tests, build and smoke pass. The existing tests for a standard controller and for the Lite 2 pass unchanged. Traces `input` and `input-demo` identical to `main`. Not checked on any hardware: there is no SN30 Pro or Mac here. No review agent: one module, one controller id.

**Next.** Edward says whether the buttons and the d-pad work on the Mac.

## 2026-12-26 · M2 piece 2: hits cost a life · PR #172

**Edward's full flight** (screenshot of the debrief, Chrome on his Mac, build before this one; the controller was the SN30 Pro as far as his messages say):

| | |
|---|---|
| Final score | 162,150 |
| Hits taken | 15; terrain hits 0 |
| By district | Neon Port 2, Switchyard 0, Lower Valley 1, Arc Reactor 0, Crown Gate 10, Super Warden 2 |
| At the end | Cannon 4, missiles 4, 2 drones, 36 power-ups collected |

Read against the plan: 15 hits against three lives, three extra lives by 162,150 points (30,000, 80,000, 130,000) and a shield for each banked reserve is close, so the shipped defaults are left as planned: 3 lives, 2.5 s safe, shot speed 100%. Crown Gate is where a run will be decided. Each life lost also takes weapon levels, which will raise the hits taken after it; that is not in his numbers.

**What.**
- `FlightScene.strikeFighter` asks `takeHit` (src/survival.ts). Safe: nothing. Free (Invulnerable, the demo, the arrival, the valley fly-in): counted, burst and cue as before. Shield (a reserve is banked): the reserve is spent, `clearEnemyFire()` destroys every enemy shot and missile, a ring pulse 150 px wide (`"shield"` in src/shot-end.ts) and the `shield` cue; 1 s safe. Life: a life and one level each of cannon and missiles, a blast, a 6 px camera shake, the `playerDown` cue; 2.5 s safe, blinking 12 times a second.
- Until piece 6 a run cannot end: the last life is given back.
- Terrain costs a life. `terrainHitCost`, `valleyHitPenalty` and `hitOutcome` are gone, with their tests.
- Tune panel: a folded **Survival** section (lives 1 to 9, safe time 0.5 to 5 s, enemy shot speed 50 to 100%), saved as `survival` in `shmup.tuning`. The Fighter section is built by the same function now.
- Trace tool: every existing trace and the combat summary set `scene.invulnerable`, so they still fly their whole stretch at their loadout. Two new traces fly with costs on, `survival-yard` and `survival-crown`, and log lives, reserves, weapon levels and safe time each step. The plan named `survival-chips` at Neon Port; Crown Gate was recorded instead, as the district his flight shows matters.

**A mistake caught before merging.** The plan gave the camera shake a reach of 6, as pixels. `shakeIntensity` takes a share of the playfield's width, so 6 threw the picture 800 px and the screen went black for the 260 ms of the shake. Found by looking at a screenshot of the running scene; now 0.0175 (about 6 px), and the plan is corrected.

**Review** (separate agent, smaller model). No must-fix. Fixed: the fighter could stay dim through the debrief if the Super Warden died while it was safe (it is drawn in full once cleared). Fixed: four tool pages had been reformatted by accident and are restored.

**Checks.** Format, lint, typecheck, 924 unit tests, build and smoke pass.
- Traces against `main`: 13 of 15 identical. `flight-valley-ahead` and `flight-valley-free` differ from their first terrain hit, by the 250 points no longer taken (score 1300 to 1550, and 800 to 1050). The combat summary's tables are identical. The two new traces repeat exactly on a second recording.
- Simulated (headless Chromium, 834×1112, Switchyard link): a hit took a life and a level of each weapon and gave 2.5 s; a hit 1 s later did nothing; one after the safe time took another. With a reserve banked and two shots landing in one step: all 8 shots cleared, one reserve spent, no life lost, 1 s safe. Hits in the arrival, the valley fly-in, the demo and with Invulnerable on were counted and cost nothing. The fighter's alpha alternated 0.35 and 1 while safe. No page errors. The Tune panel shows the three sliders at 3, 2.5 and 100.
- `survival-crown`: the scripted fighter, which never dodges, lost three lives in the first 12 s of Crown Gate at the full loadout. It is not a measure of a pilot, but with his 10 hits there it says Crown Gate needs his eye first.
- Not checked: any hardware; the two new sounds by ear.

**Next.** Edward plays it. Then piece 3 (lives and pips on the display); until then the pause panel does not show lives either.

## 2026-12-27 · M2 piece 3: lives and drone pips on the display · PR #173

**Edward on build `5dc8dcc`** (question tool): losing a life "Too subtle"; the safe time "About right"; the shield "Never saw it fire"; Crown Gate's difficulty "Can't tell without lives on screen".

**His second flight** (iPad Safari, debrief screenshot, hits costing): score 162,100; 8 hits taken, 0 terrain; Lower Valley 1, Crown Gate 3, Super Warden 4. He ended at cannon 1, missiles 0 and no drones.

**What.**
- Lives at the top right as one fighter mark each (`^` in the vector font), in place of HITS; HITS stays where hits cost nothing (the demo, Invulnerable). The pause panel has a Lives line.
- Drones: after the letter D, one pip for each flying drone by its health (`*` 3, `:` 2, `'` 1), in place of the count. **Not as planned**: three pips each ended 9 px under the formation strip (the test caught it). Reserves stay `+n`.
- A drone that is hit is filled white for 0.1 s, stepped by the wing itself, so it is the same in the traces.
- Losing a life is stronger: a white camera flash (160 ms), a 12 px shake for 360 ms (was 6 px, 260 ms) and LIFE LOST under the top bar for 1.5 s. The shield reads SHIELD.

**Why the shield never fired** (read from the code, not measured): a reserve is banked only when cannon, missiles and four drones are all full, and a lost drone takes a reserve to replace itself. After a life is lost the weapon levels are down, so chips go to weapons. It is a design question for Edward, in the handoff.

**Checks.** Format, lint, typecheck, 926 unit tests, build and smoke pass. Traces `input-demo`, `flight-yard-ahead`, `flight-boss-free` and `survival-crown` identical to `main`; the other thirteen not run. Simulated (headless Chromium, 834×1112): screenshots show five and two life marks, the pips for drones at 3, 2, 1 and 3 hit points with `+5` clear of the formation strip, the flash with LIFE LOST, and the pause panel's Lives line; a hit drone was white and returned to its tint. The pips for 2 and 1 hit points are hard to tell apart at that size; full against damaged is clear. No review agent: display only, plus three constants. Not checked on hardware.

**Next.** The open questions in [handoff-2026-12-27-m2.md](handoff-2026-12-27-m2.md), then piece 4.

## 2026-12-27 · Two carriers before the Super Warden; a plainer shield · PR #174

**Edward's notes.** "I think we should have two Carriers appear before the Super Warden." and "I think the automatic shield should be more distinct visually. like when we take a hit, I think it might be too subtle."

**What.**
- A second carrier (`lastCarrierHandler`, a `CarrierHandler` with a 70 px `lift`) flies on the last 10 s pass before the Super Warden only, from the other side, at y 140 above the first at 210. Each drops a chip. His wording could also mean two more than the pass already has; this reading gives two in all, and it is asked back.
- The shield: the pulse now sweeps to 520 px in 0.8 s (was 150 px in 0.5 s) with heavier rings and two following rings, the screen flashes teal for 180 ms, and a ring holds round the fighter for the second it is safe. SHIELD under the top bar came with PR #173. The stronger life-lost signal also came with PR #173, after his "Too subtle".

**Review** (separate agent, smaller model): no findings on the carrier's handling or timing. One optional note taken: the ring is not drawn while the fighter is hidden.

**Checks.** Format, lint, typecheck, 927 unit tests, build and smoke pass. Traces `input-demo`, `flight-yard-ahead`, `flight-reactor-free` and `flight-boss-free` identical to `main`. `crossing-crown-boss` differs from the frame the second carrier enters (line 5577070, an extra `carrier` at y 140), as intended. The other traces were not run; `survival-crown` will differ the same way. Simulated (headless Chromium, 834×1112, Crown Gate link): the second carrier was never visible before the last pass; 3.5 s into it the two were at (191, 210) and (182, 138); destroying both dropped two chips and counted two carrier kills. Screenshots show the teal flash, the rings and the ring round the fighter. Not checked on hardware.

**Next.** Edward's playtest, then the open questions in the handoff.

## 2026-12-27 · Reserves banked more easily; two carriers right before the Super Warden · PR #175

**Edward's answers** (question tool, build `598588d`): reserves "Bank them more easily"; power loss "Keep it; see how two carriers help"; carriers, typed: "2 should appear right before the super warden shows up. they should not try to hide when the super warden is about to arrive."; life-lost signal "Not played yet".

**What.**
- Carriers. PR #174 put a second carrier on the whole last pass, and both retreated with everything else 3 s before the Super Warden. Now the last pass has no carrier of its own; 5 s before the Super Warden two set out, one from each side (y 210 and 270), on their own clock (`stepLastCarriers`). They are left out of the retreat and of `clearSky()`, so they are still crossing as the Super Warden comes in, and are recalled after 12 s or when the field is cleared. A flight that starts at the Super Warden does not have them.
- Reserves. The drone chip's track now has room until four drones fly and five reserves are banked (`trackFull`, `chipEffect` in src/pickups.ts), so drone chips stay in the cycle and each banks a reserve. With every weapon full, every chip is a drone chip until the cap. Nothing is banked past 5: that is the cap from plan piece 4, arriving early; its surplus-chip bonus is not built.

**Review** (separate agent, smaller model). One must-fix, fixed: if the Super Warden were destroyed while the pair was still out, they would hang on the cleared screen; `clearField` now recalls them. One comment reworded.

**Checks.** Format, lint, typecheck, 930 unit tests, build and smoke pass. Traces: `input-demo` and `flight-boss-free` identical to `main`. `flight-yard-ahead`, `lock-port` and `crossing-crown-boss` differ from their first chip on (a drone chip's colour where the cycle gave a cannon chip), as intended at the full loadout; the rest were not run and will differ the same way. Simulated (headless Chromium, 834×1112, Crown Gate link): the pair became visible at 4.98 s before the Super Warden, at y 210 and 270 from opposite sides, and neither retreated; with the fighter firing, both were shot down before it arrived and dropped chips. On the Super Warden link no carrier showed on screen. The chip rules are covered by unit tests, not by a running-scene check. Not checked on hardware.

**Next.** Edward's flight on this build; then the surplus-chip bonus (the rest of piece 4).

## 2026-12-27 · Edward: the ship should be destroyed, drop its chips, and a bomb · PR #176

**His words** are quoted in full at the top of [handoff-2026-12-27-m2.md](handoff-2026-12-27-m2.md): a hit should destroy the ship, a new fighter should fly up from below, three chips for the levels lost should be thrown forward and drift down, and he is thinking about a super bomb. He also asked whether to start a new chat; the answer given was yes.

**What.** Documentation only: the handoff now starts with these requests, what they change in the M2 plan, and the questions to ask him first. Nothing is built.

**Next.** A new chat reads the handoff, asks him those questions, updates the plan, then builds the death and respawn.

## 2026-12-27 · Project notes live here, not in agent memory · PR #177

**Edward.** "I notice you're adding a lot to memory. Maybe we should store that in a log on the repo." Then, on where the rule goes: "Maybe you should put that in that log file and just make sure to read it."

**What.** The rule is at the top of this file, and the M2 handoff points to it. The agent's memory for Surrender held about 25 dated notes; a keyword search found their subjects already recorded in `agents/`, so it now holds only where to look. One wrong pointer in the handoff is fixed. Documentation only.

**Next.** Unchanged: the requests at the top of [handoff-2026-12-27-m2.md](handoff-2026-12-27-m2.md).

## 2026-12-27 · Project rules in their own file · PR #178

**Edward.** He wants a project-specific agents file that agents can update, separate from his general practices in AGENTS.md. He also stated two rules newer than the copied text: merge when CI is green, after an independent review for significant changes; and he now also plays with an SN30 Pro in Chrome on his Mac.

**What.** [project.md](project.md) holds "Project specifics" and "Shmup project rules", copied from AGENTS.md word for word apart from three relative links. It wins over AGENTS.md where the two differ. Seven differences between the copied text and the log or the repository are listed at its top and not corrected in the text. The M2 handoff's reading order points to it. AGENTS.md is not edited here: Edward added its "Read agents/project.md next" line himself (`8a11e09`) and will delete the two moved sections by hand. Documentation only, so no review agent.

**Checks.** A script compared the copied sections with AGENTS.md, with only the three links changed, and every relative link in the file resolves. `npm run format:check` passes; it does not cover `agents/`.

**Next.** Edward deletes the two sections from AGENTS.md and says whether to correct the outdated lines. Then the requests at the top of [handoff-2026-12-27-m2.md](handoff-2026-12-27-m2.md).

## 2026-12-27 · The M2 plan: a destroyed ship, chips from the wreck, a super bomb · PR #179

**Edward's answers** (question tool):

| Question | Answer |
|---|---|
| What a life costs, and the chips | "Lose 2, throw 3": cannon and missiles lose a level, drones stay, the third chip is a bonus drone chip |
| How the new fighter arrives | "Quick, then you steer": gone 0.5 s, flies up 0.7 s, safe time from when he has control |
| Where | "Below the wreck" |
| Super bomb | "A button, beside the shield". This was not the recommended option, which was to decide after the respawn |
| Bomb button | "A; speed moves to Select" |
| Bomb supply | "Collect bomb chips", not the recommended set per fighter |
| Bomb effect | "Heavy damage ahead", not the recommended clearing of the whole screen |
| The newest build | "Not flown it yet" |

Typed afterwards: "This super bomb should be very wide too. I'm thinking half the width of the screen."; "The bomb blast should be very intense visually and have equal audio intensity."; and "When features are green, merge them."

**What.** Documentation only. [m2-plan.md](m2-plan.md) gains pieces 2b, 2c, 4b and 4c, and its order table changes: piece 9 moves ahead of the bomb, because the hold-to-slow trial shares the A button. The handoff points to them. Three sets of details are the agent's proposals: P13 (which chips a weak ship throws), P14 (the bomb's supply and damage) and P15 (how it looks and sounds).

**Checks.** The plan's function names, hit points and limits were read from the code. The thrown chip's path (93 px up, peak at 0.95 s) is calculated, not flown. Nothing was run in the game.

**Next.** Edward looks over the plan, then piece 2b is built. Whether Select reaches the page on his iPad is not known; piece 4b measures it before any button moves.

## 2026-12-27 · M2 piece 2b: the ship is destroyed, and a new one flies up · PR #180

**Edward** looked over the changed plan and chose "Yes, and carry on to 2c without stopping", then: "Merge each PR when green."

**What.** A lost life destroys the ship: a larger blast with fragments, no fighter for 0.5 s, then a new one flies up below the wreck in 0.7 s with its engines lit. The timing is in `src/respawn.ts`. The safe time does not run until it arrives, so every hit in between costs nothing. The hidden sprite waits at y 400, where the new fighter arrives: enemies aim there and the drones gather there and keep firing. While it is away the player cannot steer, fire or collect chips, and the radar is off. Added to the plan: missiles still on the wing rails leave at once, because they would have jumped to the new position.

**Review** (separate agent, smaller model). One must-fix, fixed: enemy shots that reached the hidden ship's position were destroyed in mid-air. They now fly on.

**Checks.** Format, lint, typecheck, 934 unit tests, build and smoke pass.
- Traces against `main`: `input`, `input-demo`, `flight-yard-ahead`, `flight-valley-free`, `flight-boss-free` and `crossing-crown-boss` identical; the other seven that fly without costs were not run. `survival-yard` and `survival-crown` differ from the first life lost (the larger blast), and repeat exactly on a second run. In `survival-crown` the second life now lasts 371 steps, not 160.
- Simulated (headless Chromium, 834×1112, Switchyard link): the ship was hidden at once and visible at the same x and y 400 after 1.2 s, with 2.5 s of safe time; holding left and fire meanwhile moved and fired nothing; all four drones stayed; a pause held it still; hits at 1 s and 1.8 s after arrival cost nothing and one after the safe time took a life. A hit 0.3 s before the valley fly-in left the ship visible after it, and clearing the field brought it back. A shot aimed through the empty place flew on. No page errors. Three screenshots looked at.
- Not checked on hardware.

**Next.** Piece 2c, the chips from the wreck. Then Edward plays both.

## 2026-12-27 · M2 piece 2c: chips thrown from the wreck · PR #181

**What.** The destroyed ship throws a cannon chip and a missile chip, each only if that weapon lost a level, and always a drone chip. They fan out and fly up the screen, then drift down like any chip. They cannot be collected until the new fighter arrives. Seven chips can now fall at once (was four), so a throw does not push out the carriers' chips. The rules are in `src/pickups.ts`.

**Review** (separate agent, smaller model). One must-fix, fixed: with six or seven chips already falling, one thrown chip could take the place of another. The three places are now chosen together (`throwSlots`). One optional note left as it is: a ship lost in the last seconds before the valley fly-in loses its thrown chips, as carriers' chips are lost there.

**Checks.** Format, lint, typecheck, 943 unit tests, build and smoke pass.
- Traces: `input-demo`, `flight-yard-ahead`, `flight-boss-free` and `crossing-crown-boss` identical to piece 2b's; the others without costs were not run. The two survival traces differ from the first life lost, as intended; `survival-crown` repeats exactly.
- Simulated (headless Chromium, 834×1112, Switchyard link): from full loadout the wreck threw P, M and D with four carrier chips still falling and the carriers' cycle unchanged. A scripted chase with enemy fire removed caught all three by 2.3 s after the hit: cannon 4, missiles 4, one reserve banked. At cannon 1 and missiles 0 only D was thrown. With six and with seven chips already falling, all three still appeared. No page errors; two screenshots looked at.
- Not checked on hardware.

**To watch.** At full power, catching all three makes the loss cost only the life, and banks a shield. The chase above had nothing shooting at it, so whether it is too kind is for Edward's play.

**Next.** Edward plays pieces 2b and 2c. Then piece 4b (measure Select), piece 4's bonus, piece 9 and the super bomb.

## 2026-12-28 · The super bomb's details · PR #182

**Edward's answers** (question tool), after reading a summary of piece 4c:

| Question | Answer |
|---|---|
| How hard one bomb hits the Super Warden | "About 15%"; the plan had 7.5% |
| Whether firing it protects the ship | "Safe while it burns", not the recommended option, which was no protection |
| Supply | "As planned": at most 3, every fourth carrier chip, kept when a ship is lost |
| The lightning down its sides | "Smooth drift"; the plan's 15 redraws a second could have flickered like a strobe |
| Whether he has flown pieces 2b and 2c | "Not yet" |

**What.** Documentation only. [m2-plan.md](m2-plan.md), piece 4c: the Super Warden takes double damage (150 of 1,000), the fighter is safe for the 0.8 s the blast burns, and the lightning drifts. The agent chose how: a factor of 2, so the damage slider moves both; and the fighter's ordinary safe time, so it blinks as it does after a lost life.

**Checks.** The names the plan uses (`takeHit`, `stepSafety`, `safeSeconds`, `bossHandler`) were read from the code. Nothing was run in the game.

**To watch.** The safe time makes the bomb a second panic move beside the shield. Whether that takes away from the shield is for Edward's play.

**Next.** Piece 4b: measure Select on both controllers. Edward still has pieces 2b and 2c to fly.

## 2026-12-28 · Edward's flight with the destroyed ship, and M2 piece 4b · PR #183

**Edward's flight.** "I just did a run with the fighter destruction. It looked good." On the ship and the chips together: "They look good." From his iPad Safari screenshot, which shows neither the build nor the controller:

| Measure | Value |
|---|---|
| Result | Glass Meridian clear, 3 Reapers and the Super Warden destroyed |
| Score | 136,300 (high score 162,100) |
| Hits | 3: Lower Valley 1, Crown Gate 2. Terrain 0 |
| Power-ups | 32; ended at P4 M4 |

Not answered: whether the new ship is back too soon or too late, and whether the chips are too easy to catch. He also asked for easier Reapers and a redesigned Super Warden; the Reapers are next.

**What.** The controller test page's guided pass asks for an eighth button, Select (−), after Start, and its report names the number Select arrives as. Nothing in the game changes.

**Checks.** Format, lint, typecheck, 944 unit tests, build and smoke pass. Simulated (headless Chromium, 834×1112, a stand-in controller): the page asked for all eight buttons in order and the report ended with `Select: 8`. No page errors. Not checked on hardware. A small change to one page, so no review agent.

**Next.** Edward runs the page on the iPad with the Lite 2 and in Chrome on the Mac with the SN30 Pro, and pastes both reports. If Select does not reach the page on the iPad, ask him where speed goes.

## 2026-12-28 · Reapers: slower, one strike at a time, gloss black · PR #184

**Edward.** "The reapers are v hard. I think it may be unfair to have two attacking at once. We might stagger them in the double encounter. I would love to see the reapers re-colored to be shiny black like Darth Vader. I think I would also reduce their speed by about 15%."

**What.**

| Part | Before | Now |
|---|---|---|
| Drift pace | 0.9 | 0.77. Its slider steps by 0.01, not 0.1 |
| Closing in, sideways and vertically | fixed rates | 85% of them, on a new slider, "How quickly it closes on its target" (`closing`) |
| Right twin's first attack | 0.5 s after the left's | 2.2 s after, half a cycle |
| Striking together | allowed | Never: a Reaper starts no attack while another aims or sweeps |
| Hull | dark red, orange edges | gloss black, silver rim, white highlights; red engines, canopy and blade joints |

"Speed" is taken to mean all of its flight. The blade's warning, sweep and rest are unchanged, as he did not ask for those. The stagger alone was not enough: damage shortens a Reaper's recovery, so the twins could have drifted back together. The rule covers every Reaper on screen, so if the valley's Reaper is still alive when the twins arrive, all three share the turns. The first crack was dark ink, which black would have hidden, so on the Reaper it is red.

**Review** (separate agent, smaller model). No must-fix. One optional, taken: nothing tested the closing rate; a test now does. Noted: a browser with values saved in the Tune panel keeps its old pace of 0.9 in `?tune` flights until they are reset. Normal play is not affected.

**Checks.** Format, lint, typecheck, unit tests, build, tools build and smoke pass. The twins were stepped for 60 s at each mix of full and 10% health: never both striking, at least 9 strikes each, and turns within 2 of even.
- Traces: `input`, `flight-boss-free` and `flight-port-ahead` identical. `flight-valley-free`, `survival-crown` and `crossing-crown-boss` differ, all from the first Reaper's first step, as intended: a Crown Gate practice flight starts with the valley's Reaper. The other traces were not run.
- Simulated (headless Chromium, 834×1112, Crown Gate link moved on to the twins): screenshots of the hull whole, cracked and flashing, and of the blade out. No page errors.
- Not checked on hardware.

**Next.** Edward flies the twins: do they feel fair, and is the black easy to see on the iPad. Then the Super Warden redesign or the rest of M2, whichever he chooses.

## 2026-12-28 · The Super Warden redesign: Edward's answers · PR #185

**Edward's request.** "I would like the super warden to be redesigned to add a lot more detail. Right now it's mostly just a huge version of the patrol warden. I think it could use more color as well. red and black. Add visible gun turrets. Have the nose open up to reveal the huge Beam weapon."

**His answers** (question tool):

| Question | Answer |
|---|---|
| When | "After all of M2", not the recommended "Next" |
| What the turrets do | "Fire its present shots": they turn and fire, and cannot be destroyed |
| When the nose opens | "Open means weak", not the recommended opening as the beam's warning alone: it takes extra damage while the nose is open |

**What.** Documentation only; nothing was run. The request and answers are in [handoff-2026-12-27-m2.md](handoff-2026-12-27-m2.md).

**To settle when it is built.** How much extra damage the open nose takes, and whether a super bomb's double damage adds to it.

**Next.** Edward's two controller reports and his flight against the new Reapers. Meanwhile, piece 4's surplus-chip bonus and piece 9 need nothing from him.

## 2026-12-28 · SN30 Pro on the iPad: a flight, and its buttons put right · PR #186

**Edward's flight.** iPad, SN30 Pro: "went well." From his screenshot at 11:50, which does not show the build:

| Measure | Value |
|---|---|
| Result | Glass Meridian clear with one life left; 3 Reapers and the Super Warden destroyed |
| Score | 167,650, a new high score (was 162,100) |
| Hits | 9: Switchyard 1, Lower Valley 2, Arc Reactor 1, Crown Gate 2, Super Warden 3. Terrain 0 |
| Power-ups | 54; ended at P4 M4 D2, in the high speed |

He has not said whether the Reapers felt fair, or whether the black is easy to see.

**His controller report.** Id `8Bitdo SN30 Pro Extended Gamepad`, mapping standard, 17 buttons, 4 axes: bottom 1, right 0, left 3, top 2, Start 9, **Select 8**. He pressed L2 and R2 for the shoulder steps (6 and 7), because L1 and R1 "seemed to interact with the browser", as the Lite 2's shoulders did. And: "the mappings for the face buttons are rotated 90 degrees. So A fires the cannons."

**What.** That controller numbers its buttons by letter, as the Lite 2 does, but reports another name, so the game read it by position: A fired the cannon, B changed speed, X fired missiles and Y changed formation. Its name is now on the by-letter list in `src/actions.ts`: B fires the cannon, Y the missiles, X changes formation and A the speed, as the README says.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass; the new tests failed before the change. A small fix in one module, so no review agent. Not checked on hardware.

**Next.** Two reports are still wanted before speed moves to Select: the Lite 2 on the iPad, and the SN30 Pro in Chrome on the Mac. L1 and R1 are not to be given to any action on the iPad.

## 2026-12-28 · M2 piece 4: a bonus for surplus chips · PR #187

**Edward.** "Continue to the next task. You have my approval to make PRs and merge when green."

**What.** Once five reserve drones are banked, a chip that would bank another pays a bonus instead of nothing: 500, then 500 more each time, up to 5,000. Losing a life starts it again at 500; the shield does not. The display names it for a second, such as **BONUS 1500**, in the place a new gear is named, and a lost life or a shield is named over it.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass.
- Traces `flight-port-ahead`, `flight-valley-free`, `survival-crown` and `crossing-crown-boss` identical; the others were not run.
- Simulated (headless Chromium, 834×1112, full loadout): eight chips banked five reserves, then paid 500, 1,000 and 1,500; after a lost life the next paid 500. No page errors; one screenshot looked at.
- Not checked on hardware.

**Next.** Piece 9.

## 2026-12-28 · M2 piece 9: the hold-to-slow trial is gone · PR #188

**What.** Edward chose gears on 2026-12-26, so the other speed control he tried is removed: its action, the Shift keys, its two sliders in the Tune panel, and the switch between them. Gears fly as before, and the low and high speeds keep their sliders. Values saved for the trial are ignored. Only the speed is on A now, so the button can go to the super bomb once Select is measured.

**Review** (separate agent, smaller model; it read this and piece 4 together). No must-fix. Two optional notes taken: a dead line in `src/main.ts` and two mentions of a "speed control". One left: no unit test covers the scene's wiring of the chip bonus, only its rules; the scene has no unit tests, and piece 4's simulated run covered it.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass. Traces `input`, `input-demo`, `flight-port-ahead` and `survival-crown` identical; the others were not run. Not checked on hardware.

**Next.** The super bomb (piece 4c). It waits for two controller reports: the Lite 2 on the iPad, and the SN30 Pro in Chrome on the Mac.

## 2026-12-28 · M2 piece 4c: the super bomb, on the keyboard and the touch deck · PR #189

**Edward.** "Build the super bomb (piece 4c)", and "Continue work after this and merge PRs when green." His message said his controller reports were below, but none came through.

**What.** The bomb as planned in [m2-plan.md](m2-plan.md): the wall of light, its sound, the bomb chip, the stars on the display, the pause line, and two sliders in the Survival section. It fires from the **B** key and from **Bomb** on the touch deck; **Speed** moved to the deck's service row. **On a controller A still changes speed and nothing fires the bomb**, because the plan moves no button until Select is measured on both controllers. That move is a separate small PR.

**Choices the agent made.**
- The bomb's flash and shake replace a smaller one already under way. Phaser otherwise ignores the second.
- A second bomb can be fired once the first stops burning (0.8 s), and replaces its glow.
- The blast starts at the nose, so a shot already beside or below the fighter is not destroyed. The fighter is safe from it for the 0.8 s.
- If a chip has to take the place of a falling bomb chip, it stays a bomb.
- The service row's buttons use 10 px type, not 11, so six fit on one row at 834 px. A second row would have shrunk the playfield by 5%.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass.
- Traces `input`, `input-demo`, `flight-port-ahead`, `flight-valley-free` and `flight-boss-free` identical. `flight-reactor-ahead` first differs at frame 1950, where the fourth carrier chip is now a bomb, as intended. The others were not run: the full set ran out of memory in this workspace.
- Simulated (headless Chromium, 834×1112): one bomb destroyed a scout and a frigate in its column and left a scout beside it, took 75 from a patrol Warden and 150 from the Super Warden, and removed only the shots inside. It did not change the accuracy count. It did nothing while paused or while the ship was away. The fourth and eighth chips were bombs. Downing the Super Warden with one cleared the flight. Six moments of a blast were looked at; no page errors.
- The sound was measured, not heard: at its loudest it has at least twice the level of a lost ship.
- Not checked on hardware.

**Review** (separate agent, smaller model). No must-fix. Two optional, both taken: a blast fired near a side could destroy a carrier already off the screen, and clicking **Bomb** left it focused, so Space, meant for the cannon, would have spent the next bomb.

**Next.** Edward's two controller reports, then A and Select change hands. Meanwhile, piece 5 (hull contact).

## 2026-12-28 · M2 piece 5: flying into an enemy costs a life · PR #190

**What.** As planned in [m2-plan.md](m2-plan.md): touching the middle 60% of any flying enemy's hit area is a hit like any other, so it spends a banked reserve or a life. It deals the enemy 12 damage, which destroys a scout, striker, raider, stalker or carrier. Ground guns, a stalker still climbing, a Warden still leaving its hangar and the Super Warden dropping in cannot be touched. **Show hit areas** draws each core, and the fighter's own contact circle (6 px), in orange.

**A choice the agent made.** Ramming the last of the Super Warden's health wins the flight; the ship is not lost with it.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass.
- Traces `survival-yard`, `survival-crown` and `flight-valley-free` identical: no hull reaches the scripted fighter. The others fly with **Invulnerable** on, which skips contact, and were not run.
- Simulated (headless Chromium, 834×1112): a scout placed on the fighter was destroyed and a life was lost; a frigate went from 20 to 8 and lived; a banked reserve was spent in place of a life. Nothing happened while safe, in the fly-in, with **Invulnerable** on, or over a roof gun. The accuracy count did not change. One screenshot of the cores was looked at; no page errors.
- Not checked on hardware.

**Review** (separate agent, smaller model). No must-fix. One optional, taken: the Super Warden could be touched while it dropped in, though Edward's rule exempts scripted fly-ins. The scene checks above were run by hand and are not unit tests; the scene has none.

**Next.** Edward flies the Neon Port with **Show hit areas** on: is the contact area fair, too big or too small. Then piece 6 (game over and restart).

## 2026-12-28 · M2 piece 4c: the bomb on A, speed on Select · PR #191

**Edward.** "put the bomb on A. I gave you the info you need. add that to the handoff."

**What.** The right face button (A) fires the super bomb and Select (−) changes speed, on every controller. His SN30 Pro report from the iPad (PR #186 above) gave Select as 8. The agent had held the change for two more reports; his answer settles that they are not needed.

**Assumed, not measured.** The Lite 2 on the iPad also sends 8 for Select, because it numbers every other button as the SN30 Pro does there. The SN30 Pro in Chrome on the Mac sends 10, the usual number before Start, which was measured as 11. If either is wrong, Select does nothing or another button changes speed; the bomb on A was measured on all three.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass. Simulated (headless Chromium, a stand-in for each of the three controllers): A fired one bomb per press and Select changed speed once per press. A small change in one module, so no review agent. Not checked on hardware.

**Next.** Edward flies it: does the bomb look and sound as big as each other, and does Select suit speed. Then piece 6.

## 2026-12-28 · The bomb comes out of the fighter and its drones · PR #192

**Edward's flight** with the bomb on A: "Everything worked great." He did not name the device, or say whether he tried Select on each controller.

**Edward.** "The super bomb beam is squared off in front of the fighter at the beginning of the stream. We need to round that off so it appears to come out of the fighter itself. Possibly look like it's coming out of all of the gun pods and weapon mounts. And any drones appear to be contributing to it. Don't modify anything about damage or such based on whether you have drones or not. This is just visual."

**What.** Drawing only, in `src/bomb.ts`.
- The column's foot is rounded over 84 px from the nose, and its lightning follows the curve.
- A stream rises from the nose, each cannon pod shown, all six missile rails and each drone in sight, and bends into the foot. The streams follow the fighter and the drones; the column stays where it was fired.
- Drones are drawn again over the light as dark hulls with violet edges. In Ahead they fly inside the white core, which hid them.

**Choices the agent made.** The missile rails stream even with no missiles fitted, so a bare fighter still looks armed enough for the bomb. The blast's square box is unchanged, so its two lower corners still strike though they are no longer lit.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass.
- Simulated (headless Chromium, 834×1112): the damage checks of PR #189 gave the same numbers: 75 from a patrol Warden, 150 from the Super Warden, and the same shots removed. Sixteen pictures were looked at: full and bare loadouts, Ahead, Trailing and Roll, still and sweeping. No page errors.
- Drawing only, so no review agent. Traces were not run. Not checked on hardware.

**Next.** Edward looks at it on the iPad. Then piece 6.

## 2026-12-28 · M2 piece 6: game over, continue, start over · PR #193

**Edward.** On the bomb's new look (PR #192), from the screenshots: "I think it looks amazing." On what to do next, given pieces 6, 7, 8 and the Super Warden redesign: "do all of these in order. When PRs are green, merge." On what a continue keeps: "Weapons and drones".

**What.** The last life ends the run. The ship explodes, the display reads GAME OVER, the enemies fly on for 2.5 s, and the debrief offers **Continue** and **Start over**. The wait after the Super Warden falls is now the game's own clock, so Start pauses it (defect 3).

**Choices the agent made.**
- The last hit leaves the weapon levels alone, so a continue brings back what he was flying.
- A lost run holds no reserves by definition (a reserve is spent before a life), so none are carried.
- If missiles still in flight down the Super Warden after the last life is lost, the run stays lost.
- The safe time after a continue starts when the opening descent ends.
- Nothing is counted against the fighter once the Super Warden has fallen.
- The continue is handed over through the scene's own restart data, not a module variable as planned.

**Found on the way.** The traced textures were made again on every scene start, which would have logged an error for each on a continue. They are now kept. The smoke test's long flight has no pilot and now lost its run, so it flies invulnerable in tune mode; the short one is a plain flight.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass.
- Traces `input`, `input-demo`, `flight-port-ahead` and `survival-yard` identical. `flight-boss-free` differs only in the hits counted after the Super Warden falls. `survival-crown` differs from its last life on, as intended. The others were not run.
- Simulated (headless Chromium, 834×1112, a stand-in controller): a run lost in the Switchyard at cannon 3, missiles 1 and two drones; paused and resumed during the wait; left and right moved the choice; B continued from the Switchyard's start with three lives, score 0 and the same weapons and drones. With Continues at 0 only Start over is offered. The Super Warden's clear, a pause during it, and a loss to the Super Warden were flown too. No page errors.
- Not checked on hardware.

**Review** (separate agent, smaller model). One must-fix, fixed: a direction still held when the debrief opened moved the choice to Start over. Two optional, taken: drone beams in flight end with the run, and Space held for the cannon cannot press Continue by repeating.

**Next.** Piece 7.

## 2026-12-28 · M2 piece 7: extra lives and the clear bonus · PR #194

**What.** An extra life at 30,000 points and then every 50,000 (Edward's numbers), up to five lives, with a rising cue and **EXTRA LIFE** on the display. Clearing the flight pays 5,000 for each life left, and the debrief lists it.

**Choices the agent made.**
- A continued run wins extra lives too, from its new score of 0, although it sets no high score. The plan said both that it should and that it should not.
- The display says EXTRA LIFE, not the plan's EXTEND, which is arcade jargon.
- No life is won once the run is over, so the clear bonus cannot win one.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass. Simulated (headless Chromium): a kill past 30,000 gave a fourth life once; none came while invulnerable; clearing with two lives paid 10,000 and the debrief said so; a run already lost was paid nothing. Traces `flight-port-ahead` and `survival-yard` identical. Not checked on hardware.

**To watch.** Edward's last full runs scored 136,300 and 167,650, which is two or three extra lives. Whether that is right is for piece 11.

**Next.** Piece 8.

## 2026-12-28 · M2 piece 8: the Super Warden's fan and entry · PR #195

**What** (defect 5). The shipped fan has six shots, so its middle gap sat exactly on a fighter that stayed still. Each fan is now turned by half a gap, to one side and then the other, so one shot is always aimed at the fighter. The Super Warden takes no damage for the 1.8 s it drops in; a hit still flashes. A super bomb fired during the drop-in is therefore wasted on it.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass. Traces `flight-boss-ahead` and `flight-boss-free` differ, as intended; `survival-crown` was not run. Not checked on hardware. A small rule change in two modules, so no review agent of its own; the redesign's review covers these files.

**Next.** The Super Warden redesign.

## 2026-12-28 · The Super Warden redesign · PR #196

**Edward's request and answers** are under PR #185 above. On 2026-12-28 he moved it ahead of the rest of M2.

**What.**

| He asked for | Built |
|---|---|
| "a lot more detail", not "a huge version of the patrol warden" | Its own hull: stepped armour, engine blocks, wing blades, claws beside the nose, bolts, vents and running lights. It cracks in the same four stages |
| "red and black" | Black hull, two reds, bright red edges that run toward orange as it breaks up |
| "visible gun turrets" that fire its present shots and cannot be destroyed | Six. Each turns to the shot it is about to fire, or to the fighter, and its barrels glow and flash |
| "Have the nose open up to reveal the huge Beam weapon" | Two doors swing aside as the beam starts to aim, show the cannon charging, and shut 0.9 s after the beam |
| "Open means weak" | 1.5 times the damage while the nose is open, and the health bar burns white |

**Choices the agent made.**
- **1.5 times.** He had not said how much. It is a slider in the Tune panel ("Damage taken while the nose is open", 1 to 3).
- **The super bomb is left out of it.** He set its share at "about 15%", so it stays 150 whether or not the nose is open.
- **The attack pattern is the same where it matters.** The turrets stand in the curtain's own lanes. A fan's shots are aimed so that, at the fighter's range, they arrive where they always did, one of them straight at the fighter. They set out from the turrets, so their paths near the hull are new.
- **A hit lights the hull up in brighter reds** where it used to turn white. Under steady fire, white hid all the detail and flickered over a third of the screen.
- The hull is as wide as before and its hit area is the same to within a pixel.

**Measured** with the trace tool's scripted fighters, before and after: at weapon level 1 the fight went from 99 s to 87 s, at level 2 from 48 s to 42 s, and at full loadout from 19.7 s to 17.4 s, about 12% shorter. It was already short at full loadout; its length is M4's to settle.

**Checks.** Format, lint, typecheck, unit tests, build, tools build and smoke pass. Traces `flight-port-ahead`, `survival-yard` and `survival-crown` identical; the boss flights differ, as intended. Simulated (headless Chromium): eight pictures of each state looked at, before and after the change to the flash. No page errors. Not checked on hardware.

**Review** (separate agent, smaller model; it read this with pieces 7 and 8). One must-fix, fixed: the turrets and doors were drawn over the fighter when it flew across the hull. One optional, taken: a fighter close under the nose could sit between the aimed shots. Two left: the points for downing the Super Warden can win a life, which the clear bonus then pays for, as intended; and with the rest after the beam tuned under 1.6 s, the doors shut abruptly.

**Next.** Edward flies it. Then pieces 10 and 11, which need him.

## 2026-12-28 · Calmer hit feedback · PR #197

**Edward**, by voice. "when enemies are getting hit and they flash white, um, the Super Warden shows it off in particular, where it's basically white all the time because you're constantly bombarding it with cannon fire ... Maybe make the flash shorter, or make it not flash white. um, it should be possible to see that they're individual hits, but I don't think we want to do what it's doing now." He did not say which build he had flown; PR #196 had already changed the Super Warden's flash from white to bright red.

**What**, for every enemy that flashes (`src/hit-flash.ts`):
- **Not white.** A hit lights the enemy's own colours 40% of the way to white, and the Super Warden's 16%, because it fills so much of the screen.
- **Shorter, with a rest.** Lit for 0.05 s (it was 0.085 s), and then no new flash until 0.16 s after the last began. Before, each hit started the time again, so steady fire never let it end.
- The sparks where shots land are as they were.

**Measured**, simulated at full loadout on the Super Warden: 44 hits a second landed, it was lit 20% of the time, and it pulsed about 4 times a second. At that rate each hit cannot have a flash of its own; slower fire still shows every one.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass. Pictures of the Super Warden and a patrol Warden, lit and unlit, looked at (headless Chromium). Drawing only, so no review agent; traces not run, because every texture change on a hit differs by design. Not checked on hardware. The turrets and nose doors light one frame after the hull.

**Next.** Edward flies it. The lit share and the rest are `hitFlashRules` and `hitLift`, if he wants it stronger or weaker.

## 2026-12-28 · M2 piece 10: sound levels · PR #198

**Edward**, on the iPad's speakers (2026-12-24): the cannon covers the hit on his fighter, and enemy fire is too quiet.

**What.** Enemy fire, and a hit that costs nothing, play at twice their level. The fighter's weapons and the explosions drop to 35% for a moment under any hit on the fighter: that one, a lost ship and the shield. Two sliders in a new **Sound** section of the Tune panel set both by ear. The measurements and the numbers are in [m2-plan.md](m2-plan.md), piece 10.

**Choices the agent made.**
- All the numbers. They come from computed levels, not from listening.
- A lost ship's own sound is no louder, so the super bomb keeps at least twice its level. The drop makes its room instead.
- Voice lines, pickups, locks and growls do not drop. Neither does enemy fire.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass. Simulated (headless Chromium, 834×1112): a hit in the Switchyard at full loadout took the weapons to 0.35 and back to 1; the slider saved, reloaded and reset. No page errors. Traces were not run: nothing in the simulation changed. **Nobody has heard it**, on any device.

**Review** (separate agent, smaller model). Nothing that must be fixed. Three gaps in the tests, all closed: a second drop starting during the first, explosions under the super bomb, and the mute button. One thing to listen for: a possible faint tick on the iPad when hits land very close together.

**Next.** Edward listens on the iPad's speakers. The iPad must not be muted, and headphones would not answer the question. Then piece 11, the tuning pass with him.

## 2026-12-28 · A thud when a shot lands · PR #202

**Edward**, by voice. Told that hits on enemies made no sound: "I think I do want them, and I would look for something like a short thud ... at like 700 hertz, 800 hertz. Like a kick drum ... but of course it has to be quick because it'll happen a lot. I think it would also be a good idea to mostly only do it on enemies that uh, can take several hits. Like the scouts might not make sense." And: "if you can hear hits on the fighter, you should be able to hear hits going the other way as well." He named M.U.S.H.A. for its "really good, substantial thud noises".

**What.** A 0.07 s thud (`enemyHitSound` in `src/sound-levels.ts`) when a shot lands on an enemy that survives it. Its pitch falls fast from 1,100 Hz to 740 Hz like a kick drum's, with the same fall an octave below for weight. A third slider in the Tune panel's **Sound** section, **Your hits on enemies**, sets its level.

**Choices the agent made.**
- **Which enemies:** any that is still flying after the hit, so a scout never thuds and neither does the shot that kills; that one has its explosion. A striker, at two hit points, can thud once. The rooftop guns thud too, though they do not flash.
- **How often:** at most one every 0.16 s, the pace of the hit flash, for all enemies together. About 44 hits a second land on the Super Warden at full loadout.
- It drops with the weapons when the fighter is hit, and each one varies in pitch by up to 5%.

**Measured** as in piece 10: +5 dB against the held cannon through the small-speaker filter, about half the level of enemy fire as it is now played.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass. Simulated (headless Chromium, 834×1112, cannon held at full loadout, 25 s each): 47 thuds on the Super Warden and 15 in the Switchyard, never closer than 0.16 s. No page errors. Traces were not run: nothing in the simulation changed. **Nobody has heard it**, on any device.

**Review** (separate agent, smaller model). Nothing that must be fixed in the game. Left as they are: a hit during the Super Warden's drop-in thuds though it does no damage, as it already flashes; and an enemy that survives the super bomb or a ramming thuds too. No unit test covers `flashHull` playing the thud, because the scene has none; the count in the running game above is its check.

**On the Super Warden's look** (PR #196), from a picture: "it looks amazing." He has not said he has flown it.

**New tasks from the same talk, none started:** weightier explosions ([#199](https://github.com/funkatron/Shmup/issues/199)), cloaked Reapers ([#200](https://github.com/funkatron/Shmup/issues/200)) and music ([#201](https://github.com/funkatron/Shmup/issues/201)). His words are in the issues.

**Next.** Edward listens to this and PR #198 together on the iPad's speakers.

## 2026-12-28 · Too many enemies at once, and two more tasks · documentation only

**Edward**, by voice: "sometimes there are just so many enemies on the screen at one time. Especially as you get further into the level", and of the patrol Wardens, "sometimes you kind of don't even notice when those things open up underneath you". Recorded as [#203](https://github.com/funkatron/Shmup/issues/203), with his ideas: space things out, give every heavy an entrance, use more ground enemies. The missile curtains should become cruise missiles he can shoot down: [#204](https://github.com/funkatron/Shmup/issues/204).

**Measured** (scripted weaving fighter, simulated): four or more kinds of enemy are on screen 82% of the time in Crown Gate at weapon level 1, 36% at level 2 and 7% at level 4. The Switchyard's Warden opens with 11 other ships on screen at level 1. The table is in the issue. The script was not kept.

**Next.** Edward says whether a first pass at pacing comes before piece 11. The tuning pass would otherwise settle lives and shot speed against a crowd that is about to thin out.

## 2026-12-28 · The valley cinematic is taken out · PR #206

**Edward**, by voice: "for now take out the little cinematic that happens for the transition into the valley. Right now, it just doesn't work ... the 3D object can at times overlap or be on the screen at the same time as the 2D sprite. And it just doesn't look right."

**What.** The pilot flies and fires all the way into the Lower Valley. The 3D fighter, the orbiting camera, its surge and the two lines of text are gone. The camera still eases down into the valley over ten seconds, and no new enemies arrive in that time, as before.

**What else changes with it.**
- Shots, chips, drones and enemies on screen at the border now carry on. The cinematic cleared them all.
- A hit in those ten seconds costs what any hit costs.
- "For now": the old code is in the history at `6d1890e`, in `src/valley-camera.ts` and `beginValleyFlyIn` in `src/main.ts`.
- The fighter's 3D model stays for the opening arrival and for a new fighter flying up.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass. Traces `flight-port-ahead` and `survival-yard` are identical apart from the removed drawing layer; `flight-valley-ahead` differs from its start, as intended; the others were not run. Simulated (headless Chromium): the crossing from the Switchyard and the valley's own start were flown and their pictures looked at. No page errors. Not checked on hardware.

**Review** (separate agent, smaller model). One must-fix, fixed: the cinematic was also the only thing that removed a patrol Warden left alive in the Switchyard, so it would have followed the pilot through the whole valley, kept the Arc Reactor's hangar shut and paused the curtains. It now breaks off at the border, holds its fire and flies away up the screen (`PatrolHandler.leave`); flown in the running game with the Warden left alive, it was gone within about two seconds. Leftover comments, a line in the README and an unused setting of the 3D model were cleared as well.

**Also said, and noted in the issues:** a spiral of cruise missiles ([#204](https://github.com/funkatron/Shmup/issues/204)), and Zanac's way of adjusting to the player ([#203](https://github.com/funkatron/Shmup/issues/203)). For M3, a screen that shows the controls of the controller in use, in [roadmap.md](roadmap.md).

He also asked after two parts of the plan that stand: the arcade screens (M3), and splitting the route into two levels with a way to make more (M4 and M5).

**Next.** Edward flies into the valley. Then his answer on pacing.

## 2026-12-28 · The first thud is rejected; three louder ideas to choose from · branch `punchier-hits`

**Edward**, by voice, on a clip of the thud of PR #202 and the cannon: "those sound more like a xylophone or a pretty, like very stock sound of a machine gun or typewriter. I really want something with better sound design, more cinematic-y. And more low end. It's got to be punchy." And: "Think about how a gun sounds in a movie. And think about how gun hits sound like in a movie." This replaces his earlier 700 to 800 Hz.

**Why it failed** (measured): the thud held nothing under 300 Hz and rang on one note, 746 Hz.

**Three candidates**, each a hit and a matching cannon: a crack, a mid-range crunch, a low thump and a short room, squashed together, and no two alike. Thwack is short and dry, Armour has dull plate under it, Shell is a small explosion with debris. `agents/sound-candidates/hits.py` makes the clips (Python with numpy and scipy, and ffmpeg). The game is unchanged: PR #202's thud is still live.

**Next.** He picks one, or parts of several. Then port it to `src/impact.ts`, with several versions of each sound to take turns, and check the level on the iPad's speakers. The same recipe is the likely start for the weightier explosions ([#199](https://github.com/funkatron/Shmup/issues/199)). A clean clip of M.U.S.H.A.'s effects would help; his earlier recording has the music over it.

## 2026-12-28 · New hit sounds, by size of the enemy · PR #207

**Edward**, by voice, on the three candidates: "number 2 for these smaller things that get hit, and number 3 for the bigger things."

**What.** Armour (a round slamming into plate) for raiders, stalkers, strikers and roof guns; Shell (a small explosion) for carriers, frigates, Reapers and both kinds of Warden. Scouts and killing shots stay silent, as before. Each has four versions that take turns. They are files made by `scripts/generate-combat-sounds.py`, and `src/combat-clips.ts` loads and picks them. The synthesized thud of PR #202 is gone.

**The echo.** Edward: "all of our explosions have a bit of reverb in them. They sound like they're echoing across a canyon or something. So I think it's important to be consistent with that." So the hits share the explosions' tail and their two echoes, at a lower level. **For later, not now:** he wonders about dry sounds with environmental effects added by the game.

**Choices the agent made.**
- Levels, against the held cannon through the small-speaker filter: about +6 dB small and +8 dB large. Enemy fire is +10 dB.
- The limit of one sound every 0.16 s now runs separately for each size, so a roof gun does not silence a Warden.
- Files, about 310 KB in all, and not live synthesis: what he heard is what plays, and there is no pause to make them on the iPad. The echo and a new random seed came after he chose, so they are not the very clips he heard. Until they load, hits are silent.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass. Simulated (headless Chromium, full loadout): only large hits sounded at the Super Warden, both sizes in the Switchyard, and every version loaded. No errors. **Not heard in the game by anyone yet.**

**Review** (separate agent, smaller model). Nothing that must be fixed. Two gaps in the tests closed: which hull counts as which size, and which files belong to it. Left as it is: a sound that fails to load is tried again only when sound is next unlocked, as the voice lines are.

**Waiting for his ears** (clips sent in the chat, recipes in `agents/sound-candidates/`, the game unchanged):
- **The cannon:** "a combination of a 50 millimeter cannon and add in some lasery sounds", for "our high rate of fire". Three: mostly cannon, half and half, heavy plasma.
- **A hit on his fighter:** he asked to hear one in the same style. Two: hull slam, slam and sparks.

## 2026-12-28 · New cannon, and new sounds for hits on the fighter · PR #208

**Edward**, by voice, on the clips of PR #207: "I like number 2" for the cannon, which is half and half, and "I like your idea for the fire hit sounds": the hull slam for a hit that costs nothing, and a longer, bigger slam and sparks for losing a ship. Then: "put those in push and merge."

**What.** `scripts/generate-combat-sounds.py` makes six cannon shots, three hull slams and two lost ships, and `src/combat-clips.ts` picks among them so that no version plays twice running. The shield keeps its own sound. The older synthesized cannon and hits play only until the files have loaded. The enemy hits are unchanged.

**Choices the agent made.**
- Cannon: as loud as the one it replaced, through the small-speaker filter; its files are about 0.4 s with the canyon echo, and the shot itself drops about 16 dB before the next, 125 ms later.
- Lost ship: 1.2 s, with four beeps where the clip had two. **He has not heard this longer version.**
- Fighter hits: about 9 dB over the held cannon through that filter, roughly 1 dB under the old hit. The lost ship was first set louder, but that broke the rule that the super bomb is at least twice as loud as losing a ship, so it came down. A test now holds the recorded files to that rule.
- As with the enemy hits, a new random seed and the echo mean these are not the very clips he heard. All the sound files together are about 750 KB.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass. Simulated (headless Chromium, Switchyard, full and starting loadouts, 45 s each): the cannon and lost-ship files played, no cannon version repeated, no page errors. The hull slam did not come up there; a unit test covers it. Traces not run: nothing in the simulation changed. **Not heard in the game by anyone yet.**

**Next: his ears, on the iPad's speakers.** Is the cannon right when held down, and does losing a ship stand out? The two cannons he passed over are still in `agents/sound-candidates/cannon.py`.

**Review** (separate agent, smaller model). Nothing that must be fixed. Two gaps in the tests closed: other weapons never play the cannon's files, and the cannon's level is held.

## 2026-12-28 · Hit sounds in step with the cannon · PR #209

**Edward**, after flying PR #208: "The only issue I have is that when I hit an enemy, the rate doesn't match the rate of fire from my cannons."

**Why.** Hit sounds were limited to one every 0.16 s for each size of enemy, the pace of the hull's flash, while the cannon fires every 0.125 s. Under steady fire some shots were heard and some not, in a drifting rhythm.

**What.** The limit is now 0.7 of the time between cannon shots (0.0875 s at 8 shots a second), taken from `cannonRules.shotsPerSecond` in `src/sound-levels.ts`. Every shot that lands is heard once, however many bolts it has. The flash keeps its own 0.16 s.

**Choice the agent made.** Levels are unchanged. About 8 hits a second where there were about 6 is roughly 1 dB more under steady fire; the **Your hits on enemies** slider covers it if that is too much.

**Checks.** Format, lint, typecheck, unit tests, build and smoke pass. A unit test fires 16 three-bolt shots at the cannon's pace and hears 16 hits. No review by a separate agent: one number and its test. **Not heard in the game by anyone yet.**

## 2026-12-28 · Playtest: hit sounds under rapid fire · build `d3fdb9a`

**Edward**, on the iPad, after flying the Switchyard with the full loadout to check that an enemy "sounds like it's taking rapid fire": "That sounded good." This is PR #209's change. He did not comment on the new cannon, the hull slam or the lost-ship sound of PR #208 in that flight; those still wait for a word from him.

**Later the same evening**, asked how the new cannon and the sound of losing a ship were in that flight: "Both good." So PR #208's cannon and lost-ship sound are accepted by ear. The hull slam (a hit that costs nothing) has not come up for him yet. Asked what comes next, he chose the pacing pass ([#203](https://github.com/funkatron/Shmup/issues/203)) over cruise missiles and cloaked Reapers.

## 2026-12-28 · Pacing: Edward's four answers and a plan · branch `pacing-pass`

**Edward**, asked before any change, chose: small enemies **thin out** when a heavy enters (nothing new launches, ships already flying stay); the heavies are the **patrol Warden and the Reaper** (not the frigate or carrier); **keep the route's length**; **ground enemies are the next job**.

**The plan** is [pacing-plan.md](pacing-plan.md): measure crowding in the trace summary, replace "everything on every pass" with a hand-written pass table, add two rules (a pass sends nothing when the sky is still full; never two heavies at once), then he flies it. **Nothing in the game has changed yet. Waiting for his go-ahead.**

**His go-ahead, the same evening:** build all pieces. And for Crown Gate, where a Warden is out ten seconds before the two Reapers: "Let them overlap here." The plan is changed to match.

## 2026-12-28 · Pacing piece 1: the summary measures crowding · PR #211

**What.** `npm run trace -- summary` prints a second table for each scripted fighter: the share of the flight with four or more kinds of enemy ship flying, the most ships and the most heavies (patrol Wardens and Reapers) at once, and the other ships flying as each patrol Warden arrived. The scene answers through a new `crowdSample()`. It counts ships inside the playfield, without roof guns or the Super Warden. The game plays exactly as before.

**The baseline** (simulated, weaving fighter, before any pacing change):

```
Weaving fighter, crowding
row          | loadout 1                            | loadout 2                            | loadout 4
             | 4+ kinds  ships  heavies  at arrival | 4+ kinds  ships  heavies  at arrival | 4+ kinds  ships  heavies  at arrival
Neon Port    |       3%     12        0  -          |       0%      9        0  -          |       0%      7        0  -
Switchyard   |      46%     20        1  9 8        |       8%     13        1  4 1        |       0%     12        1  2 1
Lower Valley |       4%     19        1  -          |       4%     15        1  -          |       0%     12        1  -
Arc Reactor  |      65%     24        2  14 7       |      25%     18        1  12 1       |       6%     16        1  5 0
Crown Gate   |      59%     25        2  14         |      38%     20        3  12 1       |      10%     15        2  4 1
Boss         |       0%      0        0  0          |       0%      0        0  0          |       0%      0        0  0
```

It differs a little from #203's table, which also counted ships outside the playfield. The picture is the same: at loadout 1 the Switchyard, Arc Reactor and Crown Gate are crowded about half the time or more, and their first Wardens arrive among 9 to 14 other ships.

**Checks.** Format, lint, typecheck, unit tests (1,060), build. All 17 traces identical before and after. No review by a separate agent: the game's behaviour is unchanged.

**For the next agent:** in a cloud session, `npm run trace -- record` with every trace at once can run out of memory. Record three or four traces at a time by naming them.

## 2026-12-28 · Pacing piece 2: a hand-written pass script · PR #212

**What.** `passScript` in `src/encounters.ts` says what each of the 44 passes sends, in place of "everything, on every pass after the opening". Run `npm run timeline` to read it. Its rules, each held by a test:

- A type new to the pilot flies a pass alone first (carrier, raider, frigate, strikers in Neon Port; stalkers in the valley).
- A pass with a patrol Warden or a Reaper sends nothing else, and the pass before each Warden is light scouts only. The valley's Reaper now arrives alone; it used to come over light scouts.
- At most two types a pass, three in Crown Gate only.

**Three enemies now launch with their pass.** The raider, the strikers and the stalkers ran on their own clocks (7 s and 12 s), so a single pass written for them could come and go without one. Each handler has a `passBegins()` the scene calls as a pass starts: the raider sets out at once and flies once a pass; the strikers' launch clock and the stalkers' wave start again, unless one is still flying.

**The join sliders are gone** from Tune ("the pass each type joins"), with `Tuning.joins`. A `joins` object saved by an older build is ignored. Edward was told before the work began and did not object.

**Measured** (simulated, weaving fighter; the baseline is in the entry above):

```
Weaving fighter, crowding
row          | loadout 1                            | loadout 2                            | loadout 4
             | 4+ kinds  ships  heavies  at arrival | 4+ kinds  ships  heavies  at arrival | 4+ kinds  ships  heavies  at arrival
Neon Port    |       0%      8        0  -          |       0%      7        0  -          |       0%      6        0  -
Switchyard   |       0%     10        1  0 0        |       0%      6        1  0 0        |       0%      5        1  0 0
Lower Valley |       0%      4        1  -          |       0%      3        1  -          |       0%      3        1  -
Arc Reactor  |       7%     12        2  1 0        |       0%     11        1  0 0        |       0%      8        1  0 0
Crown Gate   |       8%     22        3  1 0        |       0%     14        3  0 0        |       0%     13        2  0 0
Boss         |       0%      0        0  0          |       0%      0        0  0          |       0%      0        0  0
```

- Four or more kinds at once: from 46 to 65% down to 0 to 8% at loadout 1, and 0% at loadouts 2 and 4.
- Other ships flying as a Warden arrives: 0 or 1, where it was up to 14.
- What is left at loadout 1 in Arc Reactor and Crown Gate is a Warden that outlives its pass. Piece 3's rule is for that.
- Hits taken fell steeply too (Neon Port, weaving, loadout 1: 3). **The route may now be too quiet in places.** That is for Edward's flight to say, and the script is one line per district to change.

**Checks.** Format, lint, typecheck, unit tests (1,056), build, smoke. Traces: the two input traces and the two boss flights are identical; every district flight, crossing, lock and survival trace differs, as it must.

**Not flown by anyone yet.**

**Review** (separate agent, smaller model). No fault in the code: it traced the raider, strikers and stalkers through consecutive passes and found no jump, vanishing or second launch at the shipped speeds. Fixed from it: two README passages that still described the old build-up and the join sliders. Left, and known: no test covers the three `passBegins()` calls in `main.ts` (the scene has no unit tests; the summary's numbers would show it); and with a squadron tuned so slow that it is still flying when the next pass begins, that pass's own launch comes late.

## 2026-12-28 · Pacing piece 3: a pass that waits, and one heavy at a time · PR #213

**What.** Two rules in the new `src/pacing.ts`, for what the pass script cannot see:

- **A pass sends nothing new if 12 or more enemy ships are still flying as it begins.** The scene decides once at the start of each pass and keeps to it. The route's last pass always flies, for its two carriers. A flight's first pass always flies too.
- **A patrol Warden's hangar stays shut for 30 seconds after a Reaper arrives**, as it already did while another Warden is out. Crown Gate is the exception Edward chose: its last Warden and the two Reapers may overlap.

Tune has a new **Pacing** group with one slider, "Ships flying that hold the next pass back" (4 to 30, default 12), saved under `pacing` in `shmup.tuning`.

**Measured** (simulated, weaving fighter):

```
Weaving fighter, crowding
row          | loadout 1                            | loadout 2                            | loadout 4
             | 4+ kinds  ships  heavies  at arrival | 4+ kinds  ships  heavies  at arrival | 4+ kinds  ships  heavies  at arrival
Neon Port    |       0%      8        0  -          |       0%      7        0  -          |       0%      6        0  -
Switchyard   |       0%     10        1  0 0        |       0%      6        1  0 0        |       0%      5        1  0 0
Lower Valley |       0%      4        1  -          |       0%      3        1  -          |       0%      3        1  -
Arc Reactor  |       7%     12        1  0          |       0%      9        1  0          |       0%      8        1  0 0
Crown Gate   |       8%     22        3  1 0        |       0%     14        3  0 0        |       0%     13        2  0 0
Boss         |       0%      0        0  0          |       0%      0        0  0          |       0%      0        0  0
```

**Against the plan's targets:**

1. Four or more kinds at once, 0%: met at loadouts 2 and 4 everywhere, and at loadout 1 in three districts. **Missed at loadout 1 in Arc Reactor (7%) and Crown Gate (8%)**, where a heavy that is still alive counts as a kind beside a two- or three-type pass.
2. At most 6 other ships as a Warden arrives: met, 0 or 1.
3. Never two heavies outside Crown Gate: met.

**Found on the way, not changed:** a practice link into Arc Reactor or Crown Gate brings the valley's Reaper in at once, because its arrival time is already past. With weak weapons that Reaper now keeps Arc Reactor's first hangar shut, so the simulated loadout 1 and 2 flights there meet one Warden, not two. With the full loadout the Reaper falls in time and both arrive. Whether a practice link should bring that Reaper at all is a question for Edward.

**Checks.** Format, lint, typecheck, unit tests (1,065), build, smoke. All 17 traces identical to piece 2's: they fly the full loadout, where neither rule comes into play. **Not flown by anyone yet.**

**Review** (separate agent, smaller model). One fault that had to be fixed, and one it found in piece 2:

- **A Reaper never leaves.** As first written, a Reaper the pilot only dodged would have kept both of Arc Reactor's hangars shut for good, on passes that send nothing else. Now a Reaper holds a hangar shut only for its first 30 seconds (`heavyMomentSeconds`). With the route as it is, that never comes into play: the valley's Reaper arrives 73 seconds before Arc Reactor's first hangar opens. So a Reaper that is not shot down can share the sky with a later Warden. **For Edward: should a Reaper that lingers fly off when a Warden is due?** That also settles the practice-link note above: an old Reaper no longer shuts a hangar.
- **Piece 2 broke the two last carriers once the route was flown.** `passRoster` returned an empty roster past the last pass, and the carriers' step needs the carrier on the roster, so they would have stopped where they were as the Super Warden arrived. This was live for about half an hour. Now the last pass's roster stands after the route, with a test. Checked by reading the code and by that test, not in a simulated flight: the traces shoot both carriers down before the moment comes.

The numbers above were measured before these two fixes. The second changes nothing in them; the first can only add a Warden to the loadout 1 and 2 flights of Arc Reactor.

## 2026-12-28 · Cruise missiles: the curtains can be shot down · PR #214

**Edward**, asked before the work, chose: **three cannon hits** each; the curtain **keeps its gap**; **all four new formations** (spiral, V wedge, staggered rows, diagonal sweep); his homing missiles **lock on** to them; and the Super Warden's curtains change **now**. The plan is [cruise-missile-plan.md](cruise-missile-plan.md).

**What is built.** A curtain's missiles are now enemies (`src/handlers/cruise-handler.ts`): three hit points, a flash and the small hit sound when struck, a burst and 50 points when shot down, a line in the debrief, and a place among the targets for locks, drone beams and the super bomb. The shield still clears them with the rest of the enemy's fire. The Super Warden's curtain launches them too; its fans stay rounds. The curtain is still a straight row: **the formations are the next piece.**

**Choices the agent made.**
- Shooting one is easier than being struck by one: its hit area is 16 by 24 px, and what strikes the fighter is its 4 by 16 core, about the size of the round it was.
- They do not count as ships for the pacing rule.
- They look as they did. He said "maybe redesign them"; that is for him to see first.

**Checks.** Format, lint, typecheck, unit tests (1,078), build, smoke. Simulated: the summary's 36 flights ran with no page error. It first stopped on one, which was a real fault: a missile destroyed while its hit flash still showed had its texture set after it was gone. Fixed, with a test. Screenshots of a simulated Switchyard flight with the starting cannon show the row arrive with its gap and one missile shot out of it.

**Not flown by anyone yet.**

**Review** (separate agent, smaller model). One fault that had to be fixed: **the drones had lost their defence against curtains.** In Defensive they lock, ram and shoot only enemy shots, so a cruise missile flew through them, costing a drone a hit and carrying on to the fighter. Now a missile that meets a drone bursts on it, and in Defensive the drones lock and ram cruise missiles and the guard beams shoot them, as they did the missiles these replace. Tests for each. The review found no destroyed sprite touched anywhere, and nothing wrong at the retreat, the Super Warden's arrival and death, the shield, the bomb, game over or restart. Known and left: nothing tests the scene's own wiring of the handler.

## 2026-12-29 · Cruise missiles: four formations · PR #215

**Edward** asked for piece 2 of [cruise-missile-plan.md](cruise-missile-plan.md), the formations he chose on 2026-12-28.

**What.** A curtain is now one of five shapes, each with the two-lane gap (`src/curtain-shapes.ts`). Each district uses its own in turn:

| District | Shapes, in turn |
|---|---|
| Switchyard | straight row, V wedge |
| Arc Reactor | diagonal, staggered rows, straight row |
| Crown Gate | spiral, V wedge, staggered rows, diagonal |

The missiles of a shape launch over up to 1.3 s from the beat (`CurtainGates` in `src/handlers/route-handler.ts`), and a spiral's also sway 20 px either way as they fall. The chevrons warn of every closed lane before the beat, as before.

**Choices the agent made.**
- A diagonal changes sides with each pass, not on odd beats as the plan said: with the beats and shapes as they are, that rule would have left one district sweeping from one side only.
- A curtain once begun is finished, even if a patrol Warden arrives in the middle of it. One due while a Warden is on screen is still skipped.

**Checks.** Format, lint, typecheck, unit tests (1,096), build, smoke. Simulated (headless Chromium):
- Screenshots of 16 curtains, two passes of each of the three districts and a little more, show all five shapes with their gaps. A fighter held in the middle of each gap, with every other enemy removed, took no hit.
- Under the starting cannon, a scripted fighter that lines up on each missile shot down at least 6 of the 7 in every curtain that had time to fall, in every shape.
- The summary's 36 flights ran with no page error.
- Three traces without route curtains (Neon Port, Lower Valley, Super Warden) are identical before and after.

**Not flown by anyone yet.** In still pictures the spiral looks much like a diagonal: its sway shows only in motion.

**Next: his flight.** Does each shape read as its own, is the spiral different enough from the diagonal, and are the staggered rows fair? The plan's open questions on their look, score and speed still stand.

**Review** (separate agent, smaller model). Nothing that had to be fixed. It flew the whole route's curtains in a throwaway simulation and found no hit that could not be avoided. Two of its points were taken: when the shield clears the enemy's fire, the rest of a curtain still launching now goes too; and the staggered rows' test checks each lane. Known and left: no unit test covers the scene passing a spiral's sway on (seen working in the simulated flight), and a spiral's missiles point straight down while they sway.

## 2026-12-29 · Cruise missiles look like cruise missiles · PR #216

**Edward**, before flying PR #215: "Yes, the missiles should look different. I can tell you that before playing testing." Shown four options, he chose "C but more like a cruise missile" (C: winged, a solid dark red hull with a yellow band), at the size pictured, about twice the old one, with **body-only contact**.

**What.** A new filled hull (`src/cruise-art.ts`): a long tube with a rounded nose, thin straight wings at mid-body, small tail fins and an air intake, 24 by 32 px, with a longer and thicker flame. The Super Warden's curtain uses it too. Other enemy missiles keep the old look.

**What it changes in play.**
- What strikes the fighter is the body, 6 by 32 px (it was a 4 by 16 core). The wings do not hurt.
- A shot lands on any of it, wings included: 24 by 32 px (it was 16 by 24).
- The route's curtains now launch just above the screen and fly in whole, where the old small missile appeared 14 px down. They reach the fighter about a quarter of a second later. This was the agent's choice.

**Checks.** Format, lint, typecheck, unit tests (1,097), build, smoke. Simulated (headless Chromium): screenshots of 16 route curtains and one of the Super Warden's; a fighter held in the middle of each route gap took no hit. **Not flown by anyone yet.**

**Next: his flight,** for the look in motion, whether the gap still feels fair, and the questions of the entry above.

**Review** (separate agent, smaller model). Nothing that had to be fixed. One point taken: the solid hull could hide an enemy shot crossing under it, so cruise missiles are now drawn just below the shots. It worked out the room left for the fighter's centre: 102 px in the straight and staggered curtains, about 88 px in the spiral, and 36 px between the Super Warden's missiles (38 before).

## 2026-12-29 · Playtest: missiles, density and the boss · build `6507651`

**Edward**, after flying PRs #215 and #216 (device not said):

- "I think the missiles should be typically faster. I think we probably are relying on them too much. I think we need to vary their formation more. I didn't see a spiral one starting from the switchyard."
- "I think it would be cool if the missiles launched vertically from the top of the screen out of missile silos. And then tip their nose down."
- "I also feel like the enemy density is too light now. This switchyard frequently had gaps of 5 seconds or 7 seconds where I didn't have any targets or enemies."
- "The final boss is much improved, and the missiles worked well. It would be cool if the missiles actually launched from some sort of missile pods on the boss."
- "Let's not forget about ground enemies too."

The work, in order: density (below), the route's missiles and silos, the Super Warden's missile pods, then ground enemies.

## 2026-12-29 · No more empty sky · PR #217

**Measured first** (simulated: a scripted pilot who chases the nearest target, full loadout). Stretches of 3 seconds or more with no enemy ship on screen, before and after:

| District | Before | After |
|---|---|---|
| Neon Port | 15, the longest 14.7 s | none |
| Switchyard | 10, the longest 7.0 s | 1: the first Warden's entrance, 4 s |
| Lower Valley | 10, the longest 11.1 s | 1: the descent, 11.1 s |
| Arc Reactor | 2, the longest 4.1 s | none |
| Crown Gate | 5, the longest 4.1 s | none |

At weapon level 1 the Switchyard keeps a second one, 3.4 s, at its other Warden's entrance.

**Why it happened.** The pass script gives every pilot the same ships. One with strong weapons clears a pass in two seconds and waits for the next.

**What.**
- **Reinforcements** (`src/reinforcements.ts`): when no enemy ship has been on screen for 1.2 s, a small scout flight comes in, one of three patterns in turn. A pilot who still has something to shoot at never sees them, so they add nothing to a crowd. None comes during a Warden's or Reaper's entrance, the valley's descent, or the last 7 s before the Super Warden. Tune has a slider for it under **Pacing**, saved as `pacing.quietSeconds`.
- **A light scout pass** is four flights of three through the whole pass, where it was two.

**Crowding** (`npm run trace -- summary`): four or more kinds at once stays at 0% in the first three districts, and is no higher than before in Arc Reactor and Crown Gate. Warden arrivals still meet 0 or 1 other ship.

**Checks.** Format, lint, typecheck, unit tests (1,110), build, smoke. **Not flown by anyone yet.**

**Next: his flight.** Is the sky busy enough now, and are scouts too often the thing that fills it?

**Review** (separate agent, smaller model). Two faults fixed, each with a test: the last flight of the new light pass vanished in the middle of the screen as its pass ended, and a reinforcement still flying as a new pass began jumped to that pass's course. The full scout set's last ship had the first fault slightly too, from before this change. Also taken: none sets out in the 4 s before a Reaper.

## 2026-12-29 · Missile silos, faster and fewer curtains · PR #218

**Why:** Edward's flight of build `6507651`; his words are in the playtest entry above.

**What.**

| He said | Now |
|---|---|
| "typically faster" | curtains dive at 200 px/s, where they fell at 118 |
| "relying on them too much" | 16 curtains on the route, where there were 56 |
| "vary their formation more", no spiral in the Switchyard | no shape comes twice running; every district with curtains has a spiral; a sixth shape, the funnel, closes from the edges; the spiral sways 30 px either way, where it swayed 20 |
| "launched vertically ... out of missile silos. And then tip their nose down" | a battery of nine silos rides the street, one under each lane. Lids open over the lanes that will launch; the two that stay shut mark the gap. The missiles climb toward the camera, tip over at the top and dive |

**Choices the agent made.**
- The silos' lids replace the chevrons as the warning, 0.85 s before the launch as before. A missile then takes 0.9 s to climb and tip over.
- A climbing missile is below the fight: it cannot be hit and hurts nothing until it dives.
- No curtain on a pass with a patrol Warden: its hangar has the street.
- The Super Warden's missiles keep their speed, 250 px/s.

**Checks.** Format, lint, typecheck, unit tests (1,120), build, smoke. Simulated: all 16 curtains flown, with a fighter held in the middle of each gap and every other enemy removed: no hit, no page error. Screenshots of a launch in each district. **Not flown by anyone yet.**

**Known and left:** a tall tower at the street's edge can stand in front of one silo. Its missile still shows as it climbs.

**Review** (separate agent, smaller model). Nothing that had to be fixed. Known and left, for his flight to judge: every dive starts 42 px down the screen, and the fighter can fly up to 28 px, so one parked at the very top over a silo that has opened is struck as the dive begins. Taken, in the next PR: a test that two curtains are never less than 4 s apart.

## 2026-12-29 · The Super Warden's missile pods · PR #219

**Edward**: "It would be cool if the missiles actually launched from some sort of missile pods on the boss."

**What.** Two pods on its shoulders, three tubes in each, drawn live with its turrets and nose doors (`src/super-warden-art.ts`). Before a curtain their doors slide apart and the tubes glow. The missiles leave the tubes at 0.6 of full size, and spread to the lanes the curtain has always used over 0.55 s. The turrets fire only the fans now, and keep turning to the fighter during a curtain.

**What it changes in play.** The curtain's lanes, speed (250 px/s) and warning lines are the same. The missiles start 10 px above the hull's middle, where they left the turrets' barrels at 6 to 36 px below it, so they arrive up to 0.2 s later. They can be shot as soon as they leave the tubes, and hurt nothing until they are in their lanes. The pods cannot be destroyed.

**Checks.** Format, lint, typecheck, unit tests, build, smoke. Simulated: screenshots of one curtain from the doors opening to the missiles in their lanes, no page error. The enemy behavior tool's preview shows the pods too; the published page on claude.ai was not updated. **Not flown by anyone yet.**

**Review** (separate agent, smaller model). Nothing that had to be fixed. Two points taken: a missile hurts nothing until it has spread to its lane, since only the lanes are warned of (it can be shot all the while); and the tool's warning lines start where the game's do. Known and left: with the shots slider above 6, missiles share tubes and start on top of each other.

## 2026-12-29 · Ground enemies: Edward's answers and a plan · PR #220

**Edward**: "Let's not forget about ground enemies too", then "Start designing the ground enemies." Shown four kinds sketched in the running game, he chose **all four**: flak turrets, tanks, an armoured train and gunboats. They are to be a **steady background** and **real pressure** ("frequent fans that force you to move" was the option's wording). Missile silos **cannot** be destroyed. While the plan was being written he added: "Let's also add mobile surface-to-air missile vehicles", and "Let's give those vehicles a little more detail too. Give them a nice design pass."

**The design pass** is `src/ground-art.ts`: all five kinds as small models seen by the city's camera, with treads, grilles, hatches, muzzle brakes, wheels, windscreens and turning radars ([board](../docs/ground-enemies-design.png), [in the game](../docs/ground-enemies.png)). The pictures are drawn by that code. No part of the game uses it yet.

**The plan** is [ground-enemies-plan.md](ground-enemies-plan.md), in seven pieces. **Nothing in the game has changed. Waiting for his go-ahead.**

**Choices the agent made, in the plan for him to correct:** ground enemies stay out of a Warden's or Reaper's entrance, and hold their fire around a missile curtain; drones are no longer hurt by flying over ground guns; at most five SAM vehicles on the route.

**Checks.** Format, lint, typecheck, unit tests, build, smoke.

## 2026-12-29 · Go-ahead, and a density floor

**Edward**: "I would like to shoot for 25% less density overall than we had yesterday. No less than that. Let's start building."

**Read as:** the average number of enemies on screen over the whole route, ground enemies included, is to be **about 75% of yesterday's build as he flew it, and not below that**. Yesterday's is `8847bf9`, before the pacing passes; its gameplay is the one he flew that evening (`d3fdb9a`).

Measured (simulated: a scripted pilot who chases the nearest target, cannon held):

| Weapon level | Yesterday as flown | Floor, 75% | This afternoon (`d8c7722`) |
|---|---|---|---|
| 4 | 2.38 | **1.79** | 1.27 |
| 2 | 4.05 | **3.04** | 1.63 |
| 1 | 5.82 | **4.37** | 2.25 |

## 2026-12-29 · Ground enemies, and density up to the floor · PR #221

**What.** The whole of [ground-enemies-plan.md](ground-enemies-plan.md) but Edward's flights.

- **Five kinds on the street:** flak turrets, tanks, SAM vehicles, gunboats and one armoured train, from the hand-written `src/ground-script.ts`. They can be shot, locked and bombed, cannot be flown into, and ride on as wrecks. They keep out of the heavies' entrances, hold their fire around a curtain and never cover a silo battery; a test holds the script to that.
- **The street is the same on every flight** (`src/city.ts`, `avenueAt` in `src/scenery.ts`). It used to count its blocks from wherever a flight began, so a practice link showed other buildings than the full route.
- **Drones fly over ground enemies unhurt,** the valley's roof guns included.
- **Fuller passes:** up to three types a pass everywhere; it was two outside Crown Gate.
- **Reinforcements top up a thin sky** where they waited for an empty one: a scout flight comes when fewer than three ships have been on screen for a second, two in the Neon Port. Up to three flights may be in the air.
- **`npm run density`** measures the floor and fails below it.
- Tune, under Pacing: hit points and rate of fire for all ground enemies, and the number of ships below which the sky is thin.

**Measured** (simulated), average enemies on screen over the route:

| Weapon level | Yesterday as flown | Floor | Before this PR | Now | Share of yesterday |
|---|---|---|---|---|---|
| 4 | 2.38 | 1.79 | 1.27 | **2.09** | 88% |
| 2 | 4.05 | 3.04 | 1.63 | **3.05** | 75% |
| 1 | 5.82 | 4.37 | 2.25 | **4.65** | 80% |

The full loadout sits above the target of 75% because one setting serves every weapon level, and level 2 is the one that holds it up.

**Hits taken** by the summary's weaving fighter, which never dodges, yesterday's build against this one:

| District | Level 1 | Level 2 | Level 4 |
|---|---|---|---|
| Neon Port | 14, **33** | 5, **11** | 4, 3 |
| Switchyard | 31, 31 | 23, 22 | 19, 6 |
| Lower Valley | 36, 27 | 29, 18 | 9, 5 |
| Arc Reactor | 33, 28 | 40, 11 | 35, 4 |
| Crown Gate | 50, 37 | 46, 19 | 42, 4 |

**Watch the Neon Port with starting weapons:** it is the one place harder than yesterday. A pilot who chases targets takes 9 hits there, against 10 yesterday. Its ground script was thinned for this already.

**Checks.** Format, lint, typecheck, unit tests (1,180), build, smoke, density. Simulated: screenshots in four districts, no page error. **Not flown by anyone yet.**

**Review of the turrets and tanks** (separate agent, smaller model). Three faults fixed: ground units could no longer be hit once the Super Warden arrived, lock brackets were sized to the hidden sprite, and the debrief did not list the new kills. Also taken: turrets no longer cover a silo battery, and guns off the side of the screen hold their fire.

**Next: his flight.** Is the density right; is the ground fire the pressure he meant; are the SAM's missiles fair; does the train stand out?

**Review of the vehicles and pacing** (separate agent, smaller model). One fault fixed, with a test: the train's bonus was paid for the last car still on the screen, though another had got away. Also taken: the script's check for silo batteries now follows each unit, and the last car of a train, to the foot of the screen; and the setting saved this afternoon as `pacing.quietSeconds` is now `pacing.thinSeconds`, so a value saved before does not hold the density under the floor. Known and left: when the shield clears the sky, a SAM vehicle in the middle of a salvo still launches its second missile.

## 2026-12-29 · Edward's flight of build f278d91: too many scouts

**Playtest** (Edward, iPad, full route, cleared with 183,300, 2 hits taken, ended at P4 M4). His debrief: scout 1,034, striker 80, stalker 18, raider 10, frigate 8, carrier 7, patrol 6, reaper 3; flak 31, tank 10, sam 5, gunboat 5, traincar 4; missile 108.

His words:

- "I think we have too many scouts. Also they should vary movement more and become more complex in their formations."
- "We should vary colors of the ground vehicles much more. Orange gets boring. Maybe we should make the scouts more detailed too."
- "Let's allow two heavy enemy types at a time. This includes wardens, reapers, stalkers, frigates, and raiders."
- "I killed 1000 scouts and less than 10 of other enemy types. We need much more diversity"
- "Tracks the numbers of enemy types to ensure diversity"
- "Take some inspiration from galaga and Gyruss for scouts and missiles"

**Cause of the scouts.** The top-ups added in PR #221 to reach his density floor were all scout flights, and a pilot with full weapons empties the sky every few seconds.

## 2026-12-29 · A mixed sky: fewer scouts, more of everything else · PR #222

**What.**

- **Top-ups by turns** (`src/reinforcements.ts`): a thin sky now calls raiders, strikers, a frigate or stalkers as well as scouts, by a list of turns for each district. A type is not called before the pass that introduces it is over.
- **Pass script** (`src/encounters.ts`): scouts in 16 of 44 passes, in sets of 6 to 10 where they were 12 and 20; raiders in 15 passes, frigates 14, strikers 14, stalkers 9.
- **Two heavy types at a time** (`src/pacing.ts`): Wardens and Reapers always come; stalkers, frigates and raiders wait when they would be a third type. A Warden's pass sends another type. The Reaper's 30-second moment and its Tune value are gone. The valley's first Reaper still enters alone.
- **Raider pairs** from Arc Reactor on.
- **Scout movement** (`src/scout-paths.ts`): loop, arch, V, a Gyruss spiral that circles as a ring, and a Galaga station whose scouts dive at the fighter one by one. A set flies out on its own clock, so the next pass no longer takes its scouts off the screen.
- **Scout art:** canopy, wing stripes and lamps, fins, intakes; three skins by movement: orange, yellow for divers, pink for rings.
- **Ground liveries:** eight; rust is now one tank in four and nothing else.
- **Curtains:** the swoop (the wall slides as one, Galaga's formation sway) and the braid (neighbouring lanes sway against each other). Every district keeps a spiral.
- **`npm run density`** also counts kills by type and what struck the fighter, and fails on the mix.

**Measured** (simulated chasing pilot, whole route). Kills, his flight first for comparison:

| | His flight, f278d91 | Level 4 | Level 2 | Level 1 |
|---|---|---|---|---|
| scout | 1,034 | 466 | 377 | 253 |
| striker | 80 | 327 | 200 | 144 |
| raider | 10 | 75 | 51 | 37 |
| stalker | 18 | 66 | 22 | 13 |
| frigate | 8 | 30 | 20 | 12 |
| carrier | 7 | 6 | 5 | 5 |
| Scouts' share of flying kills | 89% | 48% | 55% | 53% |
| Density, against the floor | | 2.08, 1.79 | 3.36, 3.04 | 4.78, 4.37 |

**It is harder.** The same pilot, which never dodges, is struck 61, 147 and 200 times at levels 4, 2 and 1; on the build before it was 13, 76 and 126 by the same count. Nearly all of it is shots: strikers, raiders and stalkers fire far more than scouts do. Two things were eased for this: the Neon Port's turns keep half scouts, and raider pairs start at Arc Reactor, not the Switchyard. The enemies' own rates of fire are Edward's Tune values and were left alone.

**Not done.** Missiles did not get a path of their own in the Galaga or Gyruss manner: a curtain's gap must stay readable from its silos, so the two new shapes sway the wall and nothing more.

**Checks.** Format, lint, typecheck, unit tests (1,215), build, smoke, density and mix. Simulated: screenshots of each scout path, the liveries and the skins; no page error. **Not flown by anyone yet.**

**Next: his flight.** Is the mix right, or still too many scouts; is it too hard now, and where; do the divers read as a threat in time; do the new curtain shapes show their gap?

**Review** (separate agent, smaller model). One fault fixed: a top-up did not count the heavy types its pass was still to send, so a raider called in the first seconds of a pass with stalkers and a frigate made three. Also taken: a raider that sets out while the last is still leaving now brings its wingman, and a frigate shot down frees the next one at once, where it held its place for twelve seconds. Left as it is, by choice: Wardens and Reapers always come, so a Warden that launches beside a Reaper and a lingering frigate makes three for a while. No test flies the scene's own wiring of the calls; the simulated flights cover it.

## 2026-12-29 · More carriers · PR #223

**Edward:** "Carriers drop power-ups. I think we need to increase their numbers."

**What.** The pass script sends a carrier in 12 passes where it was 5, in every district, never on a Warden's pass. With the two last carriers that is 13 a flight, against 6. The mix check's minimum for carriers is 10 at full weapons.

**Checks.** Format, lint, typecheck, unit tests, build, smoke, density and mix. No independent review: seven letters of the script and a test. **Not flown.**

## 2026-12-29 · Edward's Tune run on d470400 becomes the defaults, and more carriers in Neon Port · PR #224

**Edward** pasted his Tune values from build d470400 (iPad) and wrote: "I turned off scouts firing." and "I also think that in the initial section, the neon garden or whatever, we need at least 50% more carriers". Then, about the thin-sky time, taken to be what he meant by "that one": "Maybe keep that one at 1 second."

| Setting | Was | Now |
|---|---|---|
| Bombs at the start; bomb damage | 1; 75 | 2; 125 |
| Ground enemies' rate of fire | 100% | 75% |
| Scouts: leader fires after; shots | 2 s; 1 | 4 s; 0 |
| Raider shot speed | 350 | 220 px/s |
| Frigate: missiles; spread | 4; 70° | 3; 45° |
| Strikers: lane gap; first shot | 40 px; 1 s | 42 px; 2 s |
| Reapers: reach; pace | 100 px; 0.77 | 110 px; 0.9 |
| Patrol Warden: HP; others keep away; hold fire | 150; 110; 160 px | 200; 140; 200 px |
| Super Warden: HP; sway pace; height; shots | 1000; 40; 140 px; 6 | 2000; 60; 110 px; 8 |
| Super Warden's beam: warning; sweep; arc | 2 s; 3.5 s; 40° | 1.5 s; 4 s; 50° |
| Thin sky before a top-up | 1 s | 1 s, by his second message; he had tuned 2 s |

- **Carriers:** five passes of Neon Port have one, every other pass from the third; it was three. Fourteen passes over the route, fifteen carriers a flight with the last two.
- **Twin Reapers** stop at 50 px either side: at half of 110 px their hulls would have overlapped.
- "Hit areas shown" is a test view, so it was not made a default.
- **What follows from the numbers:** a bomb takes 12.5% of the Super Warden, where it was 15%. The Super Warden's engines now pass behind the score and its meter.

**Measured** (simulated): density 2.01, 3.54 and 4.65 at weapon levels 4, 2 and 1, against floors of 1.79, 3.04 and 4.37. The pilot that never dodges is struck 48, 126 and 164 times, against 68, 163 and 192 before.

**Speed, from his export:** the opening fly-in as low as 40 fps with one frame of 341 ms, 236 ms in the first second, then single frames of 34 to 47 ms about every three seconds through Neon Port, with the rate at 58 to 61 fps. No slow moment is listed after 0:59; the export does not say how far he flew. Not investigated.

**Checks.** Format, lint, typecheck, unit tests (1,217), build, smoke, density and mix; screenshots of the Super Warden at its new height. No independent review: his own values, two letters of the script and one limit with a test. **Not flown as shipped.**

## 2026-12-29 · The Super Warden back to 1000 HP · PR #225

**Edward**, on the 2000 HP that came with his Tune values in PR #224: "I did not intend to increase the super warden hit point". It is 1000 again; his other values stand. A bomb, at his new 125 damage, now takes 25% of it, where it was 15% before his Tune run.

**Checks.** Format, lint, typecheck, unit tests, build, smoke. No independent review: one number.

## 2026-12-29 · The Super Warden as it was before the Tune run · PR #226

**Edward:** "I didn't mean to change anything about the super Morgan", read as the Super Warden. Its sway pace (40), height (140 px), shots (6) and beam (2 s warning, 3.5 s sweep, 40°) are back; `src/super-warden.ts` is the same file as in build d470400. A bomb does 150 to it again, 15%, though it does 125 to everything else: its factor is 1.2 where it was 2.

**Checks.** Format, lint, typecheck, unit tests, build, smoke. No independent review: a return to shipped values.

## 2026-12-30 · Reapers arrive cloaked · PR #227

**Edward**, about to fly build `6c6275f`: "While I do my run through, can you start building out the other pieces?" Read as the requests with no code yet that need nothing from him: cloaked Reapers ([#200](https://github.com/funkatron/Shmup/issues/200)) and weightier explosions ([#199](https://github.com/funkatron/Shmup/issues/199)). Neither is merged until he has flown, so the live build does not change under him.

**What.** A Reaper slides in over 4 seconds at half its pace, drawn as three nested layers of clear glass whose edges ripple (`src/reaper-cloak.ts`). Its cloak falls in the last half second, with the growl and the health bar, and it strikes at once.

The issue's open questions, answered by the agent for now:

| Question | As built |
|---|---|
| Can it be hit while cloaked? | Yes, by the cannon, beams and the bomb; the shimmer flares. Below 80% of its hit points the cloak falls early |
| Can it be locked on to? | No, neither by missiles nor by drones |
| Can it be flown into? | No, it passes over the fighter |
| The growl? | Moves to the reveal, one for each twin |
| Does it cloak again after an attack? | No, only on arrival |
| Do both twins cloak? | Yes; the right one stays cloaked until its own turn, 2.2 s later |

- **Not a true distortion:** nothing behind it is bent. That needs a shader whose cost on the iPad is unknown.
- **Scout top-ups** stay away until 2 seconds after the cloak falls.
- **Tune**, under Reapers, Cloak: how long it slides in (0 brings back the old entrance), how fast the cloak falls, and how plain the shimmer is.

**Measured** (simulated): density 1.96, 3.28 and 4.75 at weapon levels 4, 2 and 1, against floors of 1.79, 3.04 and 4.37.

**Checks.** Format, lint, typecheck, unit tests (1,230), build, smoke, density and mix; screenshots of the slide, the reveal and the strike. **Not flown.** Done when, on the iPad, he can spot it if he looks for it and the reveal leaves time to move.

**Review** (separate agent, smaller model). Nothing that must be fixed. Taken: the hit-area view no longer boxes a cloaked Reaper. Known and left: a bomb destroys a cloaked Reaper outright, and tuning the slide shorter than "First attack after" makes the first attack wait for that instead.

## 2026-12-30 · Edward's Tune run on 6c6275f, a fuller start, and two unfair deaths · PR #228

**Edward**, with his pasted values: "apply these settings as the default. Let me know if you see anything crazy." And:

- "I want the fighter to start at level 1 with all weapons. So level 1 cannon, 1 drone, level 1 missiles."
- "increase the amount of chips dropped by 50%. I think that would mean showing carriers more often."
- "not drop smart bomb chips unless the player does not have any."
- "make sure that scouts don't come in from anywhere lower than the top 1/3 of the screen. I also want to make sure that strikers don't speed across the screen when they exit. both of these have caused me to get unexpectedly hit by enemies and lose a life. it feels kind of unfair."

**What.**

- **All 123 values** are the defaults, checked line by line against the paste. The list is in `src/shipped-values.test.ts` and in the diff.
- **Start:** cannon 1, missiles 1, one drone. A lost ship no longer takes the missiles below level 1.
- **Carriers** in 22 passes, 23 a flight with the last two; it was 15. A carrier still comes when the next pass is held back for a crowd, and no longer counts among a pass's three types.
- **Bomb chips** only when no bomb is held, still one chip in four.
- **Scouts:** crossings fly 110 to 170 px higher, and the ring now comes in over the top. A test flies every flight through every pass and holds the entry to the top 160 px.
- **Strikers** come down off the foot of the screen at a steady pace. They used to cross to one side in 0.7 s, at up to 550 px/s, just where the fighter flies.
- **Bombs against the Super Warden** stay at 15% of its health, the share settled on 2026-12-28: its factor is 1.5.
- **Missile rails** are 4 px apart, not 5: eight missiles would have hung past the wingtips.

**What stands out in the values** (told to Edward, changed nowhere):

| Value | Effect |
|---|---|
| Striker first shot, 5 s | They are off the screen before it: 0 shots from 8 squadrons (simulated) |
| Pacing: thin sky 2, 1.4 s | Density falls well under his floor, see below |
| Patrol Warden: 2 shots, 60 degrees apart | They pass either side of a fighter that stands still |
| Super Warden, 2000 HP | He took this back twice on 2026-12-29 |
| Low gear 200 px/s | The middle gear is 210 |
| Missiles: up to 8 a second for 4 damage | About 2.7 times the damage a second of before, at level 4 |
| Roof guns: 2 shots, 0 degrees apart | The two fly as one |

**Measured** (simulated): density 1.02, 1.66 and 2.78 at weapon levels 4, 2 and 1, against his floor of 1.79, 3.04 and 4.37, so `npm run density` fails until he settles which holds. The pilot that never dodges is struck 6, 11 and 34 times, against 48, 126 and 164. At full weapons no enemy shot hit it at all.

**Tests.** Eighty-one tests failed on the new numbers. The ones about how things work now run on fixed values (`src/test-rules.ts`), and `src/shipped-values.test.ts` alone checks what ships, so the next Tune run should change one file.

**Checks.** Format, lint, typecheck, unit tests (1,205), build, smoke. Density: below the floor, as above.

**Independent review** (a smaller agent, read only): nothing that must be fixed. It found by hand what the simulation had, that strikers never fire. Three small faults it named are fixed here: in the demo a lock fired missiles before the missile lesson, now that the fighter starts with them; the demo's ring was drawn inside the larger carrier; and the carrier's texture and line weight were still set for 48 px, not 72.

## 2026-12-30 · Sliders for each ground enemy, and the chat tools brought up to date

Edward: "I need to be able to tweak ground units" and "I want to update our tools for in-chat tweaking."

- **Tune panel:** seven new groups under Enemy behavior: flak turrets, tanks, SAM vehicles, gunboats, train engine, train gun cars, train cannon car (`src/ground-tuning.ts`). Each has its hit points; those that drive, their speed; those with guns, the turn rate, timing, warning, fan, shot speed and bursts; SAM vehicles, their stops, salvo and missiles. They are saved, copied and pasted like the rest. The two sliders for all of them together stay under Pacing and multiply these.
- **No default changed.** Flak turrets and the train's gun cars shared one set of numbers; each now has its own copy.
- **Enemy behavior tool:** the same seven, each driving and firing in the preview through the game's own modules (`tools/enemy-behavior/ground.ts`). Text from the Tune panel loads into them.
- **Level timing tool:** shows when each ground enemy appears.
- **Names:** the train's groups are `trainEngine`, `trainGuns` and `trainCannon`, because `guns` is the tool's saved name for the roof guns.

**Checks.** Format, lint, typecheck, unit tests, build, smoke, `npm run tools`; every ground preview opened in a headless browser with no page error. **Not tried on the iPad.**

**Independent review** (a smaller agent, read only): slider values reach the game and no default moved. Fixed: the gunboat's preview did not weave, and a SAM vehicle could be set to drive so long that it never fired (its first drive now ends at 4 s, and driving speed at 60). Left as it is: from about 30 px/s a tank or SAM vehicle can drive over a missile battery, which only looks odd.

## 2026-12-30 · Weightier explosions: three candidates to choose from · branch `explosion-candidates`

For [#199](https://github.com/funkatron/Shmup/issues/199). The game is unchanged.

**Why ours sound alike** (measured on the game's own synthesis, high-passed at 220 Hz to stand for a tablet's speaker; loudest 0.2 s):

| | Small | Medium | Large | Large over small |
|---|---|---|---|---|
| In the game now | -17.2 dB | -15.0 | -15.7 | **1.5 dB** |
| A, thud | -19.2 | -13.3 | -11.0 | 8.2 dB |
| B, blast | -18.8 | -16.2 | -9.7 | 9.1 dB |
| C, break-up | -18.8 | -15.1 | -12.2 | 6.6 dB |

The large explosion loses 6 dB on a small speaker and the small one 3, so the two end up level, as he heard on 2026-12-24.

**The candidates** use the parts of `scripts/generate-combat-sounds.py`, so they sit in the same canyon: a single heavy dry blow; a film explosion; a hull that tears apart in several blows, more for a bigger ship. `agents/sound-candidates/explosions.py` makes them. An agent cannot listen, only measure.

**Next.** He picks one, or one for each size. Then the chosen sounds go into `scripts/generate-combat-sounds.py` and `src/combat-clips.ts`, in several versions, and replace `synth()` in `src/impact.ts`.

## 2026-12-30 · Weightier explosions in the game: the blow of A, the break-up of C

Edward, on the three candidates: "combine A and C."

- **The sound:** A's heavy dry blow first, then the hull tearing apart as in C: one more piece for a small ship, two for a medium one, four for a large one. Four versions of the small, three of each other, taking turns, so no two in a row are the same.
- **Sizes:** the large one is about 7 dB over the small one on a small speaker; it was 1.5 dB. Small ones are scouts and missiles; medium ones raiders, strikers, stalkers, frigates and lighter ground units; large ones carriers, Reapers, both Wardens and heavy ground units. The patrol Warden used the medium one.
- **Tune:** an Explosions level under Sound.
- **Where:** `explosion()` in `scripts/generate-combat-sounds.py`, `explosionSound` in `src/sound-levels.ts`. The older sound, made on the spot, still plays until the files have loaded.

**Checks.** Format, lint, typecheck, unit tests, build, smoke; levels measured from the files. The older clips came out of the script unchanged. **Not heard in the game by anyone yet.**

**Also:** the level timing tool saves its whole list in the browser, so an edit made on an old build would have hidden the new stage. Saved edits now belong to the build they were made on.

## 2026-12-30 · Edward's answers on the light sky, the strikers and the boss; cloaked Reapers go live

| Question | His answer |
|---|---|
| Density is about 40% under his floor of 2026-12-29 | "Keep it this light": the floor is now 1.0, 1.65 and 2.7 at weapon levels 4, 2 and 1 |
| Strikers leave before their first shot | "Never fire": they are a ramming threat only |
| Super Warden at 2,000 HP, taken back twice on 2026-12-29 | "Keep 2,000" |
| Cloaked Reapers ([#200](https://github.com/funkatron/Shmup/issues/200)) | "Yes, put them live" |

With `firstShot` 3 and `bladeEvery` 2, a Reaper's first attack after its cloak falls is a slow fan shot, not the blade.

## 2026-12-30 · Edward's enemy tool run on c2f2f3d

Edward pasted **Copy changes** from the enemy behavior tool: 61 values for raiders, carriers, frigates, stalkers, Reapers and every ground enemy. All are the defaults now; `src/shipped-values.test.ts` lists them.

**Base speed is the tool's own.** It is an average along the path, and the preview holds it while other sliders change that path. So the pasted text was run through the tool as built from c2f2f3d, and the game got what the preview flew:

| Enemy | In the paste | In the preview | In the game now |
|---|---|---|---|
| Raider | Wider reach, deeper dive, base speed untouched | The same path at 0.71 of its speed | On screen 10 s (was 7), weave pace 1.3 (was 1.8), speed 1 |
| Frigate | Base speed 90, patrol pace 200 | Speed 0.9 | Speed 0.9 |
| Stalkers | Base speed 344, multiplier 1 | Speed 1.97 | Speed 1.95 |
| Reaper | Base speed 140, drift pace 2.43 | Pace 2.43: **the base speed slider did nothing** | Pace 2.43 |

- **Tool fault, fixed:** on the Reaper, the patrol Warden and the Super Warden, base speed and its multiplier did nothing in the preview. Read literally, his 140 px/s would be a pace of about 1.2, half as fast. He is asked if the Reaper is too quick.
- **The tool's copied text** now adds a line with the game's own speed or pace whenever it differs, so this need not be worked out again.
- Ground hit points and rate of fire are still multiplied by the two Pacing sliders (0.75 and 0.5). The preview shows the slower fire but not the lower hit points.
- The train cannon's 6 degree spread does nothing while it fires one shot at a time.

**Measured** (simulated): density 1.05, 1.90 and 2.82, over the floor of 1.0, 1.65 and 2.7; scouts 45% to 51%.

**Checks.** Format, lint, typecheck, unit tests (1,227), build, smoke, density and mix. No independent review: his values, and a small fix to a tool. **Not flown.**

Handoff: [handoff-2026-12-30.md](handoff-2026-12-30.md).

## 2026-12-30 · Edward on the tuned build

After the tuning of PR #231 went live (`6d2e291`), Edward: "It plays great." Asked next (question tool), he called the cloaked Reapers "Just right", so [#200](https://github.com/funkatron/Shmup/issues/200) is closed and their drift pace stays at 2.43. The new explosions are "Good as they are".

## 2026-12-30 · Music trial: "Subsystem" in loops that follow the flight · PR #236, issue #201

Edward sent the remix pack of "Subsystem (2020 Remaster)" (Dead Agent, *Fight Like A Robot V2*, 110 bpm): 17 stems of the whole song, the MIDI, and a screenshot of the arrangement with its bar numbers. He allowed `deadagent.s3.amazonaws.com` for this workspace so the pack could be fetched; its links expire after an hour. The pack is 1.1 GB and is not in the repository.

**What plays** (the plan he was shown in chat before sending the pack):

| Moment | Music | Cut from |
|---|---|---|
| Flying a district | Bass and synths (`stage-base`) | Bars 13 to 20: Funk Saw Bass, Cyclop, LuSH-101 |
| A patrol Warden is out | The drums come in on the next bar (`stage-drums`) | Bars 13 to 20: drum group, Percussion Hall |
| The Super Warden | A heavier section starts on the next bar (`boss-full`) | Bars 101 to 108: everything |
| A hit on the fighter | The music dips to half for a moment | |
| The super bomb | The music drops with everything else | |
| The run ends | It fades over 1.5 s, and starts from its first bar on the next flight | |

**How.** This is the issue's second way: his own recordings, in layers and sections that change on the bar.

- `scripts/cut-music-loops.py` cuts the loops, sets a section's layers by one gain so they stay in balance, and writes 160 kbit/s MP3, 345 KB each, about 1 MB in all.
- `src/music-score.ts` holds the tempo, the loops, which moment plays what, and the levels. `src/music.ts` plays them on the audio clock with no timers. A change waits at most one bar, 2.2 s.
- `src/impact.ts` has the music bus the issue asked for: a level (the new **Music** slider under Sound in Tune) feeding a dip for hits, feeding `mix`, which the super bomb already drops.
- Each file carries a tenth of a second of the loop's own end before it and of its own start after it, and the game loops the middle. So the join is not at the file's edge, and a browser that leaves the MP3 lead-in in (25 ms) only starts the music that much later.

**Choices made by the agent, for his ear to judge.** It cannot listen, only measure.

- **The bars.** 13 to 20 is the first full statement of the bass line, and the stems repeat every four bars there (measured: 0.9 or better against the bars four later for bass and drums). 101 to 108 is the only stretch with every part in.
- **What "light" is:** bass, Cyclop and LuSH-101 without drums or guitar. The guitar is kept for the Super Warden.
- **Level:** with every layer in, each section is at -16 LUFS in its files and is played at half that (`musicRules.gain`). The bass and synths alone are 4 dB quieter than with the drums.
- **Left out:** the spoken samples and the game-audio sample (tracks 14 and 15). They are not in these bars, and where they come from has not been checked.

**Licence.** The pack says: copyright 2016, 2020 Edward Finkler, CC BY-SA 4.0, and to write to him for other terms. He is the author; `src/music/README.md` carries the credit.

**Measured** (simulated). Each loop's join, decoded: the step across it is no larger than twice the usual step between samples, with the MP3 lead-in trimmed and untrimmed. In headless Chromium the three loops load, decode to 17.65 s and start together on the audio clock, in a district and at the Super Warden, with no page error.

**Checks.** Format, lint, typecheck, unit tests, build, smoke. **Not heard by anyone, and not played on the iPad.**

**Review** (separate agent, smaller model): no must-fix. Taken: the old section was stopped on the first frame after the bar, part-way through its 30 ms fade, which could click; it now stops once the fade is done, with tests for that, for a run ending while a section is still to come, and for a new flight during the fade. **Not taken, for Edward to decide:** the music plays on through pause and the demo, and on a desktop browser it keeps playing when the tab is hidden, as nothing suspends the game's sound there.

**Next: his ears.** Does it loop without a bump? Is it too loud or too quiet against the cannon? Do the drums arriving with a Warden feel right, and is the Super Warden's section heavy enough? Then the other three pieces the issue lists: clear, warning, and a second stage.

## 2026-12-30 · Edward on the music trial, and a section for each district · PR #237

**His flight** (iPad, build `c8daee3`): the whole route cleared, 212,400 points, one hit taken (Lower Valley), six patrol Wardens and the Super Warden shot down. "I wasn't able to hear changes in the music between areas."

**Checked first** (simulated, headless Chromium, the built game flown invulnerable with the cannon held): the changes did fire. In the Switchyard the drums came in on the bar when the Warden launched and went out seven seconds later, once it was shot down. In Crown Gate the Super Warden's section started on the bar as the district's loops stopped. So the trial did what it was built to do, and that was not enough to hear: nothing changed between districts, a Warden lasts about three bars against full weapons, and the music was quiet.

**Asked** (question tool):

| Question | Edward |
|---|---|
| What to build next: a mix per district, a stronger Warden change, or both | "A mix per district" |
| Did the music sound different when the Super Warden arrived | "Didn't notice" |
| The music's level against the cannon and explosions on the iPad | "Too quiet" |

**Built.**

- **Each district has its own eight bars of the song**, with every instrument that plays in them, and the Super Warden has the bars with everything. `src/music/README.md` has the table. Crossing into a district starts its part on the next bar.
- **Louder:** the music plays at twice the level (`musicRules.gain` 1, was 0.5), and the files climb from -18 LUFS in the Neon Port to -15 for the Super Warden.
- **Why it was quieter than its numbers:** only about a quarter to a third of these loops' energy is above 300 Hz, and a tablet's speaker plays little below that. The first trial's district loop was bass and bass synth alone.
- **The drums for a patrol Warden are gone.** The district loops have their drums in already, and he chose the mix per district without the stronger Warden change. The player no longer has layers; they come back with that change if he asks for it.
- Six loops at 128 kbit/s, 276 KB each, 1.7 MB in all (was three at 160 kbit/s, 1 MB).

**Choices made by the agent, for his ear.** Which bars go with which district; that the level climbs along the route; that the two effect returns are left out of the Neon Port's and the Lower Valley's loops, because those bars follow the spoken samples and would carry their echo.

**Risk.** The game's output has no limiter. Music near full level under a large explosion can now pass full scale for a moment and clip.

**Checks.** Format, lint, typecheck, unit tests, build, smoke. Measured: every loop's join is no rougher than 2.6 times the usual step between samples. **Not heard by anyone yet.**

**Simulated** (headless Chromium, flown invulnerable from the Arc Reactor): the six loops load; Crown Gate's part starts on the bar as the Reactor's stops, then the Super Warden's, and the music stops when the run is cleared. No page error.

**Review** (separate agent, smaller model): no must-fix. Taken: a test for two changes within one bar. Noted, not changed: the Neon Port's loop ends with a 20 ms fade into the near silence that comes before bar 5 in the song, which may be heard as a small dip where it repeats.

**Next: his ears again.** Can he hear each district change, and the Super Warden's? Is the level right now? Do any of the six loops bump where they repeat?

## 2026-12-30 · The game's own address: app.surrendergame.app, switched off

Edward bought surrendergame.app and asked for the web apps to move to Cloudflare at `app.<domain>`. A `cloudflare` job in `integration-check.yml` deploys the build the smoke test has flown. It is skipped until the repository variable `CLOUDFLARE_APP_DEPLOY` is `on`; the steps are in [the hosting guide](../docs/cloudflare-app-hosting.md).

**Checks.** Format, lint, typecheck, unit tests, build; `wrangler deploy --dry-run`; the pages served locally by `wrangler dev`. **Not checked:** a real deploy, and the iPad at the new address, where the high score and Tune values start empty.

**Next.** Edward adds the token and the switch. Then playtest links move to the new address.

## 2026-12-30 · Live at app.surrendergame.app; the repository is now meadestreet/surrender

Edward added the Cloudflare token and asked for the move. The game deploys to https://app.surrendergame.app/ on every merge to `main`. The repository moved from `funkatron/Shmup` to `meadestreet/surrender`; its secrets and the deploy switch came with it.

- **Playtest links** in the README, AGENTS.md, `agents/project.md` and the latest handoff now use the new address. Older log entries, plans and handoffs keep the links they had: the `funkatron.github.io/Shmup` ones no longer work, and GitHub forwards the repository ones.
- **`dev-preview` playtests** build for `/surrender/` and publish to https://meadestreet.github.io/surrender/ ([agents/pages.md](pages.md)).
- **Saved values** (high score, sound, Tune) start empty at the new address.

**Checks.** The first deploy, run 1056: the game opened at the new address in Chrome on the Mac and showed commit `37bb0a6`. Build with `--base=/surrender/`. **Not checked:** the iPad with a controller at the new address, and a `dev-preview` playtest after the move.

## 2026-12-31 · His sound levels from build 4ebad32

**His flights** (iPad, at the `meadestreet.github.io/surrender` address): the route cleared twice, 228,050 points with one hit taken (Lower Valley) and 224,350 with none. He then pasted his Tune changes. He has not yet said whether he hears the music change between districts.

| Sound | Was | Now |
|---|---|---|
| Hits on your fighter | 120% | **110%** |
| Your hits on enemies | 130% | **70%** |
| Explosions | 100% | **130%** |
| Music | 100% | **130%** |

Enemy fire stays at 70%. They are the defaults in `src/sound-levels.ts`, pinned in `src/shipped-values.test.ts`; `src/test-rules.ts` now pins the explosion and music shares too.

**Clipping, measured** from the files at these levels, one explosion over the music: none under a small explosion; under a large one with the Super Warden's music, half a millisecond is usual and 1.8 ms the most. Several explosions at once were not measured. The game still has no limiter.

**Speed, from his export:** the opening fly-in as low as 33 fps, slowest frame 141 ms, and no slow moment after it. An earlier export had 40 fps and a 341 ms frame there, so the hitch is older than the music. Not looked into.

**Checks.** Format, lint, typecheck, unit tests, build, smoke. The levels are ones he heard; the build with them as defaults has not been played.

## 2026-12-31 · The Neon Port kicks in after four bars

**Edward**: "after the intro music plays 4 bars, it kicks into a version without start-stop drums."

**Found** by measuring the stems: in bars 5 to 12, which the Neon Port looped, the drums play a bar and rest a bar all the way through. They run without a stop from bar 13.

**Built.** The Neon Port now plays bars 5 to 8 once and then loops eight bars with steady drums. The song has no such bars, so they are put together: the drums of 13 to 20 under the opening's own riff, bass and guitar from bars 9, 10, 11 and 10 again. The riff is two bars long, and bar 12, where the band stops, is the one replaced. The Switchyard still has the song's next riff, so the two districts stay different.

- A section can now have an intro: `introBars` in `src/music-score.ts`, "intro" in `scripts/cut-music-loops.py`. It is in the same file as the loop, so the audio clock runs from one into the other with nothing to schedule.
- The intro is heard at the start of every flight and on the Neon Port practice link.
- `port.mp3` is 413 KB (was 276 KB). The other five files are as they were.

**Measured.** The loop's bars are within 1 dB of each other, where the opening's rests are about 11 dB under its played bars. The intro is 4 dB quieter than the loop, so the entry is a real step up. No join has a larger step than the music itself has.

**Noticed, not changed:** the Lower Valley's loop has one drum stop, in its last bar (44).

**Checks.** Format, lint, typecheck, unit tests, build, smoke. No separate review: one small module and its data. **Not heard by anyone yet.**

**Playtest links:** merges to `main` are played at https://app.surrendergame.app/. The `meadestreet.github.io/surrender` address is for `dev-preview` builds.

## 2026-12-31 · Music: a longer opening, a warning and an ending

**Edward** (question tool, after build `523a765`): he hears the music change between districts "Yes, clearly". The Neon Port's start-stop opening: "Make it 8 bars." The Lower Valley's one-bar drum stop: "Keep the stop". Next: "Clear and warning music". Then, in chat: "Consider the last 2 beats of the intro music guitar. That might be good for clearing. For the superwarden, whatever gives the most tension", and "Feel free to use these pieces as something you can rearrange into your own ideas."

**Built.**

- **Opening:** bars 5 to 12 once, then the steady loop. Bar 9 brings in the bass and guitar, and in bar 12 the band stops before the loop kicks in.
- **Warning:** the last eight bars (17.5 s) before the Super Warden, `warningSeconds`. Two bars with the band gone, two with a kick under what is left, three of build, and one where everything stops but the guitar's pickup. Then the Super Warden's music.
- **Ending:** clearing the run plays bar 12, a stop and the guitar's pickup alone, and then the song's last hit, ringing out. It starts on the next bar, plays once and is not looped. Losing a run still fades to silence.
- **The guitar figure** is one beat long, the last of bar 12: G, G, E, E in sixteenths, found by measuring the stem. It leads into the opening's loop, the Super Warden and the last hit, so the three are tied together. Where it is alone, before the Super Warden and the last hit, it is 5 dB louder than in the song, to be heard over the cannon.

**His ear should judge** whether the figure is the one he meant, and whether the drop lands well while Crown Gate's last pass is still fighting: enemies only withdraw in the last three seconds.

**The score's timing:** the ending's last hit comes up to 4.4 s after the kill (a wait of up to a bar, then a bar), and the debrief opens at 5.2 s.

**Simulated** (headless Chromium, flown invulnerable from Crown Gate): the warning starts on a bar and plays its eight bars once, the Super Warden's section starts as it ends, and the ending starts on the bar after the kill and plays once. No page error.

**Review** (separate agent, smaller model): no must-fix. Noted, not changed: pausing during the warning stops the route but not the music, so the Super Warden may then arrive part-way through the phrase, without the guitar leading in.

**Checks.** Format, lint, typecheck, unit tests, build, smoke. **Not heard by anyone yet.**

## 2026-12-31 · Edward on the warning, the ending and the opening

He asked to hear them in the chat, and got three clips cut from the game's own files, music only: Crown Gate into the warning into the Super Warden, the Super Warden into the ending, and the Neon Port's opening into its loop. "These sound great." So the arrangements and the guitar figure stand. **Still to judge in the game** (build `e4cfde9`): how loud the lone guitar is under the cannon, and the warning's drop while Crown Gate is still fighting.

## 2026-12-31 · The music settled, #203 and #204 closed, and the slow opening frame

**Edward** (question tool, no build or device named):

| Question | Edward |
|---|---|
| The lone guitar and the warning's drop, under the cannon | "Both work" |
| Does he notice every patrol Warden opening beneath him, and can [#203](https://github.com/meadestreet/surrender/issues/203) be closed | "Yes, close it" |
| Can [#204](https://github.com/meadestreet/surrender/issues/204), the cruise missiles, be closed | "Yes, close it" |
| Where his second song, "Order Disorder" (123 bpm), goes | "Save it for a second stage" |

So stage one stays all "Subsystem". [#201](https://github.com/meadestreet/surrender/issues/201) had been closed already, on 2026-12-30, when PR #236 merged. The Zanac idea from #203, difficulty that adjusts to the player, is now [#243](https://github.com/meadestreet/surrender/issues/243).

**The opening fly-in's slow frame, looked into.** Simulated only: headless Chromium with software rendering, the Neon Port link with `tune` and `res=1`, commit `015a121`.

- **Where it is:** the frame meter's slowest frame was the second one it recorded in all four starts, 83 to 150 ms, with the processor at full speed and slowed three times. That is the first picture being drawn, before the fighter appears.
- **Before it:** `create()` holds the page for about 0.3 s, most of it `prepareTraces` drawing the ships' textures. The meter does not count that, and a continued run does not repeat it, as the textures are kept.
- **Sound is not the cause:** in three starts, a tap that turned the sound on was followed by no frame of 90 ms or more.
- **Not established:** that the iPad's 141 ms is the same frame. Its export gives only the slowest frame of each second.

**No code changed.** The agent's suggestion, not decided by Edward: leave it, as it comes before there is anything to steer.

## 2026-12-31 · M2 is closed, and Edward's first answers for M3

**M2's exit check.** Edward had already flown (build and device not named). Asked whether a hit now matters and whether the survival numbers stay (three lives, extra lives at 30,000 and then every 50,000), he chose "Yes, and keep the numbers". So piece 11 changes no value, and M2 is closed.

**The touch check of piece 11** (simulated: headless Chromium with touch, no controller, the Crown Gate link at level 1, commit `015a121`): the ship steered by drag, the run was lost after three hits, **Continue** went on from Crown Gate, a second loss and **Start over** reloaded the same link, with no page error. Both buttons are 44 px high. **Not tried by hand on the iPad.**

**Still open from M2, neither blocking:** piece 4b's Select report from the Lite 2, and proposal P13, which he has not been through.

**M3, asked before any plan** (question tool):

| Question | Edward |
|---|---|
| What comes next | "close out M2 and start M3" |
| Settings in the title's Options menu | All four offered: sound levels, continues, lives at the start, and a controls screen |
| Where the test modes go (controller test, Tune, practice by district) | "All in one Test menu on the title" |
| What attract mode shows | "The same, with lessons in the demo": title, demo flight and high score in turn, the demo keeping its lessons |

**The agent's assumptions, told to him and not objected to:** a playtest link with an encounter or loadout skips the title; the screens are drawn in the playfield in the vector lettering; the title asks for a tap or key first while sound is locked.

**Next.** Title options on an art board for him to choose from, then [m3-plan.md](m3-plan.md).

## 2026-12-31 · M3: title options and a plan

**Title options.** Three designs are on a private [art board](https://claude.ai/artifact/TmGQZ8G7PJ6WeNJXoARm4f), each at the playfield's 360 × 480 in the game's own lettering and colours: **A Marquee** (the title across the top, the fighter over a perspective grid, the menu centred), **B Blueprint** (a technical drawing of the fighter with callouts, title and menu at the left) and **C Stacked** (SUR / REN / DER in very large letters, the menu in one row). The high score shown, 228,050, is his flight of this morning. **He has not chosen yet.**

**The plan** is [m3-plan.md](m3-plan.md): twelve pieces, from four new glyphs to his exit check. It is a draft: no game code changes until he says go. Nine choices in it are the agent's (P1 to P9 in its table), among them two sound sliders in Options, B or Start to choose and A to go back, and a flight started with more than three lives setting no high score.

**Read for it, at `31cf7c0`:** the tools find the flight as the first scene and only ever open addresses with `encounter=` or `mode=demo`, so a title that starts only on a bare address leaves them alone.

**Checks.** The art board was looked at as rendered (simulated); nothing in the game changed.

**Next.** His title pick, and whether the long debrief and the pause statistics stay as page panels.

## 2026-12-31 · Edward on the title, the debrief and pause; a second round of title art

**Edward** (question tool), in his words:

| Question | Edward |
|---|---|
| Which title design | "I like A the most. I would integrate B, comma, and add drones, and blink each call out for 3 seconds. When the call out blinks, the corresponding feature is shown in action." |
| The long debrief | "Keep it behind a Details choice" |
| The pause statistics | "I would only show tally at the end. When pausing, show paused in text on the game screen and let it fade out after 3 seconds. That way people can see the paused game and maybe take a screenshot. when paused, the user can still change their speed and drone options." |
| Start building? | "in the technical blueprint image, increase the detail of the fighter. After we see it, consider putting it in the game." |

**He has not said go.** The last answer asks for a drawing first.

**Drawn, on the same [art board](https://claude.ai/artifact/TmGQZ8G7PJ6WeNJXoARm4f), as a second row:**

- **A + B, Marquee with callouts (moving):** option A with three callouts in B's manner, CANNON, MISSILES and DRONES, four drones beside the fighter, and each callout blinking for 3 s while its feature acts: twin bolts, two pairs of missiles from the wing rails, then the drones moving ahead and firing.
- **B, Blueprint, detailed fighter:** the same outline with 22 more strokes inside it: a nose probe and twin muzzles, a canopy bar, intake lips, a wing spar, an aileron and two missile rails on each wing, a spine, a drone bay hatch and engine marks. Callouts: TWIN CANNON, CANOPY, MISSILE RAILS, DRONE BAY, ENGINES.

**The agent's choices in these, for his eye:** which details the fighter gains and what the callouts are called; the three features and their order; a blink of five times a second. The outline is unchanged, so nothing about what hits the fighter would change if the drawing went into the game.

**The plan** ([m3-plan.md](m3-plan.md)) now has his title and debrief decisions, and piece 10 is rewritten as his pause. Its pause menu (P8) is withdrawn, which leaves one thing open: how a player reaches Options or the title from a flight.

**Checks.** Both boards were looked at as rendered (simulated); the moving one was caught in its cannon phase. Nothing in the game changed.

## 2026-12-31 · Edward approves the title, with B's menu; hold Start for a menu

**Edward** (question tool):

| Question | Edward |
|---|---|
| Is the moving board the title he meant | "Yes, build this" |
| The detailed fighter in the game | "On the title only, for now" |
| Leaving a flight with no pause menu | "Hold start for 2 seconds and a menu opens." |
| Start building? | "I like the style of the menu from B. Let's use that in A." |

**Done.** The [art board](https://claude.ai/artifact/TmGQZ8G7PJ6WeNJXoARm4f)'s moving title now has B's menu: a list at the lower left with a box round the chosen row. Its cannon bolts were also shortened: as first drawn they ran over the words GLASS MERIDIAN. [m3-plan.md](m3-plan.md) has all four answers; piece 10 gains the 2-second hold, with the menu's rows (Resume, Options, Quit to title) still the agent's proposal.

**He has not said go.** Twice the go-ahead question drew a design answer, so it is asked again alone.

**Checks.** The board was looked at as rendered after the menu change (simulated), and not again after the bolts were shortened. Nothing in the game changed.

## 2026-12-31 · M3 begins: Edward's go, and piece 1, four marks for the lettering

**Edward** (question tool), asked alone whether to start building M3: "Go: pieces 1 to 5". That is the lettering, the menu logic, the two scenes, saved options and the title, stopping with a playtest link to the title.

**Piece 1.** `src/vector-font.ts` gains `.` `/` `%` and `<`, for the menus' values. Nothing draws them yet, so the game looks and plays as before.

**Checks.** The new test failed first ("`.`: expected false to be true"), then passed. Format, lint, typecheck, unit tests (1,251). Traces: all 17 identical to `main` at `09eceaf`, recorded with pieces 1 and 2 together. **Not run here:** build, smoke and density, which CI's build and smoke cover; no flight code changed. No review: one module's data.

**For later pieces:** the traces must be recorded one at a time in this workspace. Four at once, the tool's own setting, ran out of memory.

## 2026-12-31 · M3 piece 2: a menu as plain functions

**What.** `src/menu.ts`: which of a menu's six buttons are held (`menuHeld`), which count as presses this frame (`stepMenuInput`), what a press does to a list of rows (`stepMenu`), and the row under a tap (`rowAt`). Two controller actions in `src/actions.ts`: `menuConfirm` on the cannon button and Start, `menuBack` on the bomb button (proposal P2). Nothing in the game uses them yet.

**Different from the plan.** The menu's keys (Enter, Space or Z to choose; Escape or Backspace to go back) are in `src/menu.ts`, not in the action map: each key has one action in a flight, and Space, Z and Escape already fire the cannon and pause. A test pins that they still do. The plan says so now.

**Seen by Edward:** the controller test page lists "Choose in a menu" and "Back in a menu" beside the cannon and bomb buttons. One assertion in `src/pad-report.test.ts` changed for that, on purpose.

**Checks.** The tests failed first (no module; three action lists short of the new names), then passed. Format, lint, typecheck, unit tests (1,266). Traces: all 17 identical to `main` at `09eceaf`, recorded with pieces 1 and 2 together. **Not run here:** build, smoke, density. No review: a new module nothing calls, and two map entries.

## 2026-12-31 · M3 piece 3: the title opens on the bare address

**What.** The game now has two scenes. Its bare address opens a first, plain title: the word SURRENDER and PRESS START. Enter, Space or Z, the cannon button or Start, or a tap starts the flight with no page load. A link with `encounter`, `loadout` or `tune` opens its flight at once, as before, and `mode=demo` the demo. The title's real picture and menu are piece 5.

- `src/start-mode.ts` decides which screen an address opens. `src/game-audio.ts` holds the one sound player both scenes use. `src/held-keys.ts` keeps a key that was tapped between two frames until a frame has read it: found when a scripted Enter went down and up before the title looked.
- The flight is still the first scene on every address the trace, density and smoke tools open.

**Changed for Edward until piece 9:** after a flight started from the title, **Fly again** and **Start over** lead back to the title, so starting again takes one more press. From a playtest link they reload the link as before.

**Checks.** Tests failed first (no module), then passed: 1,281. Format, lint, typecheck, build. Traces: all 17 identical to `main` at `09eceaf`. Density and mix pass. Smoke passes with a third flight, from the title by Enter, which fails if the page loads again.

**Simulated** (headless Chromium, 834 × 1112): Enter, a tap and the Lite 2's B each start the flight from the title with one page load and no error; a button already held as the title opens starts nothing; the Switchyard link and the demo link open as before. **Not played on the iPad.**

**Review** (separate agent, smaller model): no must-fix. Taken: the title now uses the flight's own rule for keys that belong to a focused page button, so Z starts the game after a click on Enable sound. Noted: the Fly again change above.

**Not established:** a second flight in one page load. Nothing leads back to the title without a reload until piece 9, where it is checked.

## 2026-12-31 · A new handoff for M3

The chat that built pieces 1 to 3 had grown long, so the work is handed on in [handoff-2026-12-31-m3.md](handoff-2026-12-31-m3.md): pieces 4 and 5 are next and have Edward's go. Piece 3 is live: merge `9be7e80`.

## 2026-12-31 · M3 piece 4: options that apply in normal play

**What.** `src/options.ts` reads, saves, steps and applies four options: the music's level, every other sound's level, the lives a flight starts with, and how many times a lost run can be continued. They are saved in the browser under `surrender.options.v1`. Nothing on screen sets them yet: the Options screen is piece 6. As shipped they change nothing.

- **Sound.** Every sound but the music now passes through one level, Effects. The super bomb has its own node at that same level, so it still plays over the drop it causes.
- **High score.** A run begun with more than three lives never sets it (proposal P3). This holds in tune mode too, where the Tune panel can also start a flight with more.
- **Tune mode.** The panel's Survival and Sound values win over the options (proposal P4).

**Different from the plan,** and written there: no new field on the run for extra lives, since `scoreCounted` already does the job.

**Checks.** Format, lint, typecheck, build, unit tests (1,297). Traces: all 17 identical to `main` at `e741d9a`. Smoke, density and mix pass. The new tests failed first for want of the module and the key; the check that Effects reaches the voices was also seen to fail with the voices wired the old way. **Simulated:** with five lives saved, a flight from the title starts with five marks and one from `?tune` with the panel's three. **Not checked by ear. Not played on the iPad.**

**Review** (separate agent, smaller model): no must-fix. Taken: the Effects test now covers a hit on the fighter and a voice, and the plan says a screen with no music running must call `combatAudio.levels()` itself.

## 2026-12-31 · M3 piece 5: the title

**What.** The bare address now opens the title Edward approved on the art board: SURRENDER over a detailed fighter with four drones, the CANNON, MISSILES and DRONES callouts blinking for 3 s in turn while each is shown in action, and a menu at the lower left with a box round the chosen row. **Start** begins a flight. **Options** and **Test** are dim and do nothing until pieces 6 and 7. While the browser holds the sound back, a line asks for a tap or a key; a controller press starts the game regardless.

- `src/title-art.ts` holds the picture as plain strokes, with the art board's numbers. `src/title-scene.ts` draws it and runs the menu. The fighter flown in the game is unchanged.
- **Decided here (the agent's, for Edward to change):** on the title the touch deck hides the controls that do nothing there and keeps Sound, Tune, Full screen and Watch demo. The high score shows six digits, as in a flight. A tap starts a flight only on the START row; before, a tap anywhere did.

**Edward, during this work:** "after we finish step 5, we should update from the template." That is the next change, before any M3 piece.

**Simulated** (headless Chromium, 834 × 1112): keys, a tap on START and a simulated controller's Start each begin a flight with one page load and no error. Choosing OPTIONS, and a tap beside the menu, start nothing. The playfield is the same size before and after the start. Screenshots show each row chosen, the sound line on and off, and all three callouts' turns; a row is about 63 CSS px high. Also looked at 390 × 844. **Not played on the iPad.**

**Checks.** Format, lint, typecheck, build, unit tests (1,313). Traces: all 17 identical to `main` at `e741d9a`. Smoke, density and mix pass. After the review's small changes to the title alone, the unit tests, lint, typecheck and the simulated starts were run again, and not the traces.

**Review** (separate agent, smaller model): no must-fix. Taken: a key held from the last screen chooses nothing here, only a finger or the main mouse button counts as a tap, and the menu's tests check the colours drawn. **Left as they are:** the first press of a controller the browser had not yet shown the page starts the flight when that press is B or Start, which saves a press; and the sound line would stay up in a browser with no Web Audio at all.

**Not established:** how smoothly the title draws on the iPad, and a second visit to the title, which nothing leads to until piece 9.

## 2026-12-31 · The shared rules, updated from the template

**Edward:** "after we finish step 5, we should update from the template." Then, asked about these exact changes (question tool): "Yes, open a PR for me to read".

**What.** `AGENTS.md` is now the template's own file, unchanged, from `meadestreet/project-template` at `a3a01a0`. `agents/engineering-judgment.md` and `docs/MULTILINGUAL.md`, which it links, came with it. Surrender's specifics and rules are now only in [project.md](project.md), which still wins where the two differ. Its new **Overrides** section records two decisions Edward had already made: merging on green CI, and ignoring the reduced-motion setting.

**Checks.** A script listed every line of the old `AGENTS.md` found in neither the template nor project.md: five, all older wordings of the template's own rules. Documentation only, so no game checks and no review.

**Still waiting for Edward's word:** the five corrections in project.md under "These come from the repository".

## 2026-12-31 · The title shows the real weapons, over a moving ground

**Edward,** after seeing the title: "I'd like the callouts on the title screen to use the real game cannons and missiles and drone activity." Then: "Make the perspective grid in the background scroll towards us."

**What.** While CANNON blinks, the fighter fires the flight's cannon at its top level, wing pods and muzzle flashes included. MISSILES launches the full volley of eight each second, unlocked, so they fan out and straighten. DRONES flies the four drones through Ahead, Roll and Spread for a second each, firing their beams, and then they return beside the fighter. The ground's lines come over the horizon and speed up toward the player.

- **They are the flight's own, not copies.** `src/title-weapons.ts` uses the same rates, speeds, headings, formations, beams and sprites. The bolt, muzzle flash, missile smoke and missile flight were written inside `src/main.ts`; they moved to `src/fighter-fire-art.ts` and `flyMissile` in `src/missile-flight.ts`, and the flight now uses them from there. A later change to a weapon shows on the title too.
- **Decided here (the agent's, for Edward to change):** everything is shown at twice its size, as the fighter already was; the fire passes behind the name and the menu; the title stays silent; Free, Defensive and Trailing are left out, since the first two need enemies and the third needs the fighter to move.

**Checks.** Format, lint, typecheck, build, unit tests (1,320). Traces: all 17 identical, recorded with the flight's code already moved, against `main` at `e741d9a`. Smoke, density and mix pass. **Simulated** (headless Chromium, 834 × 1112): photographed at 24 exact moments over one round; keys, a tap and a controller still start the flight with one page load and no error. **Not played on the iPad.**

**Review** (separate agent, smaller model): no must-fix. Taken: the weapons' tests pin their rules, so tuning a weapon does not break them.

**Not established:** how smoothly the title runs on the iPad, and whether it opens later now that it prepares the ships' pictures, which the flight did before.

## 2026-12-31 · Edward on the title, his go for pieces 6 and 7, and a new handoff

**Edward** (question tool):

| Question | Edward |
|---|---|
| After one full round on the iPad, how is the title? | "It's right" (the choice's wording: "Looks good and runs smoothly.") |
| May I build the next M3 pieces? | "Go: pieces 6 and 7" |

The title with the real weapons is live: merge `d35cc9d`. The chat had grown long, so the work is handed on in [handoff-2026-12-31-m3-2.md](handoff-2026-12-31-m3-2.md).

## 2026-12-31 · M3 piece 6: the Options and Controls screens

**What.** **Options** on the title opens: MUSIC, EFFECTS, SOUND, LIVES, CONTINUES, CONTROLS and BACK. A change applies at once and is saved on the device; if it cannot be saved, a red line says so. Changing EFFECTS plays the pickup chime at the new level. **Controls** draws the connected controller with what each button does, or lists the keys or the touch controls when there is none, and follows a controller as it connects or disconnects.

- **Decided here (the agent's, for Edward to change):** the fighter, its weapons and the callouts are put away on these screens, and the ground goes on moving. A tap on the left half of a value lowers it and on the right half raises it. A controller that has not been measured shows its buttons without letters.
- **MUSIC makes no sound on this screen**, because no music plays on the title yet. It is heard in the next flight.

**Simulated** (headless Chromium, 834 × 1112): both screens by keys, by taps and with a simulated Lite 2; LIVES set to 5 gives five marks in the next flight with one page load; a refused save shows the line and still applies. No page or console error. **Not played on the iPad.**

**Checks and review:** in the pull request.

**Not established:** how the levels sound on the iPad's speakers, and how large the lettering reads there.

## 2026-12-31 · M3 piece 7: the Test menu

**What.** **Test** on the title opens PRACTICE, WATCH DEMO, CONTROLLER TEST, TUNE, ROUTE TIMELINE and BACK. PRACTICE picks one of the five districts or the Super Warden, and the starting or full weapons, then FLY opens the same address as the playtest link. No row on the title is dim any more.

- **Decided here (the agent's, for Edward to change):** the bomb button ends a demo opened from this menu and returns to the title, and a line beside WATCH DEMO says so. Without it, a player with only a controller had no way out of the demo, because a controller hides the deck that holds the link.

**Simulated** (headless Chromium, 834 × 1112): with a simulated Lite 2, Test, Practice, Switchyard, Full, Fly opens `?encounter=yard&loadout=max` in the Switchyard; the demo starts with no page load, and A returns to the title. Taps open the controller test, Tune and the route timeline. No page or console error. **Not played on the iPad.**

**Checks and review:** in the pull request.

**Next:** Edward's playtest of pieces 6 and 7, then his go-ahead for pieces 8 to 12, asked alone.

## 2026-12-31 · Edward on pieces 6 and 7, and the high score line

**Edward** (question tool):

| Question | Edward |
|---|---|
| After trying the Options, Controls and Test screens on the iPad, how are they? | "They're right" |
| A flight started with 4 or 5 lives does not set the high score, and the Options screen does not say so. Should it? | "Yes, add a line" |

**What.** While LIVES is over 3, Options shows MORE THAN 3 LIVES SETS NO HI SCORE under the rows. If a change could not be saved, that line is shown in its place. One module and no change to a flight, so no traces and no separate review.

**Simulated** (headless Chromium, 834 × 1112): the line comes at 4 lives and goes at 3. **Not played on the iPad.**

## 2027-01-01 · Edward's go for the rest of M3, and piece 8: the stage card

**Edward** (question tool), asked whether to build pieces 8 and 9: "Go: pieces 8 to 12", the choice's wording being "I build through to your exit check, with a playtest link after each piece."

**What.** A flight begun from the title opens with STAGE 1 and GLASS MERIDIAN over the fly-in, fading over its last 0.4 s. A continued run's card names the place it goes on from. The demo and playtest links show none.

**Simulated** (headless Chromium, 834 × 1112, stepped by hand): the card stands clear of the fighter's close-up at 1 s, is fading at 2.4 s and is gone on arrival; a continue in the Switchyard reads SWITCHYARD; a playtest link shows none. **Not played on the iPad.**

## 2027-01-01 · M3 piece 9: the tally, and leaving a flight without a page load

**What.** When a flight ends, its score, life bonus, enemies destroyed, accuracy, continues and NEW HI SCORE come up over the playfield one line at a time, and then the choices: CONTINUE on a lost run, PLAY AGAIN, TITLE and DETAILS. A playtest link's flight has FLY AGAIN in place of the middle two. DETAILS opens the old long report with one button, Back. Nothing but FLY AGAIN loads the page again.

- **Decided here (the agent's, for Edward to change):** a cleared flight is headed STAGE CLEAR; the report no longer types itself out, now that it is asked for.

**Simulated** (headless Chromium, 834 × 1112, at `?res=1` for speed, stepped by hand): lost, DETAILS, PLAY AGAIN; cleared, TITLE, START; the demo from the Test menu and back; a continue; a tap on TITLE: one page load throughout. FLY AGAIN on `?encounter=crown` opens the same address. **A later flight is the same as the page's first:** for 40 s from the fighter's arrival, every enemy, shot, drone and score matched, after a lost run, a cleared run and the demo. Explosion debris is thrown at random and was left out. **Not played on the iPad.**

**A note on checking in a browser.** `tools/trace/trace.mjs` serves on port 5199. A check of your own that uses the same port while traces run can be shown the other worktree's build. That was the unexplained stale page in PR #259. Give your server another port, with `strictPort: true`.

## 2027-01-01 · M3 piece 10: pausing

**What.** Start pauses and PAUSED shows for three seconds over the frozen flight, with no panel. Speed and formation can be changed while paused. Holding Start for two seconds opens RESUME, OPTIONS and QUIT TO TITLE; Quit asks NO or YES, with NO first. P, Escape and the deck's Pause button do the same. A flight pauses by itself when the page is hidden or the controller disconnects. The statistics panel is gone; the tally's DETAILS has its numbers.

- **Decided here (the agent's, for Edward to change):** a paused flight resumes as Start is let go, so that Start can be held for the menu instead; tune mode's menu has no OPTIONS, and a link's flight no QUIT TO TITLE.
- **A formation chosen while paused** shows on the strip at once; the drones move to it when the flight goes on.

**Simulated** (headless Chromium, 834 × 1112): with a simulated Lite 2, the word at 1 s and the bare flight at 4 s; speed and formation changed while paused, and the bomb kept; the menu at 2 s and not at 1 s; Options and back; Quit, and a new flight from the title; a pause as the controller goes. The deck's button taps and holds. Smoke now starts from the title, quits by the menu and checks that the page was loaded once. **Not played on the iPad.**

**Still open for Edward:** the music goes on playing while paused.

## 2027-01-01 · M3 piece 11: attract mode

**What.** Left alone for 20 s, the title gives way to the demo for 45 s, then to the high score for 8 s, and comes back, with no page load. Any button, key or tap returns to the title and chooses nothing there. An open menu never gives way.

**Simulated** (headless Chromium, 834 × 1112, 82 s of game time): title, demo at 20 s, high score at 65 s, title at 73 s, and the demo again after another 20; B in the demo returns to the title and, still held, starts nothing; Start then begins an ordinary flight. **Not played on the iPad.**

**Next:** piece 12, Edward's exit check.

## 2027-01-01 · The music plays on quieter while paused

**Edward** (question tool):

| Question | Edward |
|---|---|
| After the exit check on the iPad with the Lite 2, how is it? | "Not played yet" |
| The music goes on playing while the flight is paused. What should it do? | "Play on, quieter" |

**What.** The music drops to 35% of its level over 0.2 s as a flight pauses, and comes back as it resumes or as the title opens. The 35% is the agent's, in `musicRules.paused`, for Edward to change by ear.

**Checked** by a test on a stand-in for the browser's audio. **Not heard** on any device.

**Next:** Edward's exit check (piece 12), and with it the level of the music in a pause.

## 2027-01-01 · Three more pieces for M3: a real demo, a top 10 and initials

**Edward:** "add one more task to M3 to make it a proper attract mode showing gameplay demo. Also, add a proper high score list of the top 10 scores. Add a task to also allow entering 3 characters for high scores. As attribution." Then (question tool):

| Question | Edward |
|---|---|
| What should the new attract-mode demo show? | "Self-playing pilot": it aims, dodges and uses missiles, drones and bombs in the real game. The lessons stay under Test, Watch Demo |
| What should the top 10 list hold before anyone has played? | "Ten preset scores", with his current high score added |
| Should playtest links enter the top 10? | "No, title flights only" |
| How far should I go? | "Plan only" |

**What.** Pieces 13 (the demo), 14 (the top 10) and 15 (the initials) are in [m3-plan.md](m3-plan.md), before the exit check, which keeps its number, 12. The plan had put a table of scores out of scope; that line is gone. This changes two of his earlier answers, on his word: attract mode's demo no longer teaches, and a playtest link no longer sets the high score.

**Decided here (the agent's, for Edward to change):** *P10* to *P15* in the plan. The one that takes something away is *P13*: a flight that is quit enters nothing, where today its high score is kept.

**Not established:** whether the pilot will look like a person playing. Nothing is built.

**Next:** his go for pieces 13 to 15.

## 2027-01-01 · Edward's exit check of pieces 1 to 11

**Edward**, after playing on the iPad, answering the question that offered the exit check: "D. It's good." He then chose to merge the plan for pieces 13 to 15 and hold the build (his "Ç", read as C; for him to correct).

**What this settles.** Pieces 8 to 11 (stage card, tally, pause, attract mode) are played and good. M3 stays open for pieces 13 to 15, and its exit check is played again after them.

**Not established:** which controller he used, and whether the music's level in a pause (35%, the agent's) was judged by ear. He did not mention either.

**Next:** his go for pieces 13 to 15.

## 2027-01-01 · The lessons stay in attract mode, second

**Edward,** while reading the plan: "keep the demo/teaching mode as a secondary part of the attract mode."

**What.** Piece 13 in [m3-plan.md](m3-plan.md) now shows both: the pilot's demo, then the lessons, then the top 10. The lessons are today's teaching flight, unchanged. This takes back part of his answer of the same morning, that the lessons would be under Test, Watch Demo only.

**Decided here (the agent's, for Edward to change):** *P16*, the order and the lessons' 30 s.

**Also:** PR #266, the plan for pieces 13 to 15 with his exit check, is merged at `be7e6ad` and deployed. Nothing is built.

**Next:** his go for pieces 13 to 15.

## 2027-01-01 · M3 piece 14: the top 10 high scores

**Edward** (question tool), asked what next with the plan merged: "A", the choice's wording being "Go: build pieces 13 to 15", one pull request per piece.

**What.** The device keeps ten high scores in place of one, under `surrender.scores.v1`, starting from ten presets. The score saved before is brought in as `YOU`. A flight enters when it ends, and only if it began from the title; a quit flight enters nothing. The tally says NEW HI SCORE for first place and RANK for the others, and attract mode shows the list where it showed the one number. Until piece 15, a new entry is under `AAA`.

**Simulated** (headless Chromium, 834 × 1112, at `?res=1`, stepped by hand, with 1 life): an earlier high score of 162,100 heads the presets; a flight from the title that scored 1,400 took second of three and first of two, was still there after a reload, and loaded the page once; the same flight from `?encounter=yard` left the list and the top bar's HI SCORE as they were. No page or console error. **Not played on the iPad.**

**Checks and review:** in the pull request.

**Not established:** what high score Edward's iPad holds at app.surrendergame.app, and so whether `YOU` will be on his list.

**Next:** his look at the list, then pieces 13 and 15.

## 2027-01-01 · M3 piece 15: three initials for a high score

**Edward** asked for it that morning ("allow entering 3 characters for high scores. As attribution.") and gave the go for pieces 13 to 15.

**What.** A flight that makes the top 10 asks for three initials between the tally's lines and its choices, by controller, keys or touch. The list follows with that flight's row in gold, for 6 seconds or until a press, and then the choices. The initials given last are saved under `surrender.initials.v1` and offered first the next time. The score is in the list before the initials are asked for, so closing the page loses nothing.

**Decided here (the agent's, for Edward to change):** the heading `YOUR INITIALS`; the 6 seconds; a score whose initials are never finished stands under the ones that were offered; a tap on a letter itself picks it. *P15* as planned: no time limit and no word filter.

**Simulated** (headless Chromium, 834 × 1112, at `?res=1`, stepped by hand, with 1 life and points given to reach the list): a real loss with B held, which entered nothing; the initials by a simulated Lite 2, by keys and by taps, each saved and each offered the next time; the controller dropping out during the entry; H and W typed without hiding the controls; a page closed during the entry, whose score was kept; a continued flight and a link's flight, which were asked for nothing; and storage blocked. No page or console error. The smoke test now loses a flight and gives its initials by controller on every build. **Not played on the iPad.**

**Checks and review:** in the pull request.

**Not established:** how the letters feel under the Lite 2's D-pad, and whether a player still pressing B as the tally ends skips past the letters. B held does nothing, but B pressed again and again does count.

**Next:** his initials on the iPad, then piece 13.

## 2027-01-01 · Edward plays the initials

**Edward** (question tool), asked whether the game asked for his three initials after a flight of 191,850 that cleared the stage: "Yes, and it worked well". Piece 15 is played.

**Edward,** of attract mode: "I never saw a proper flight in attract mode." He had not missed one: attract mode still shows the old teaching flight, and piece 13 is what puts a real flight there. He chose to have it built in a new chat.

**Not established:** which device and controller he used, and the initials by touch or after a reload. He did not mention them.

**Next:** piece 13.

## 2027-01-01 · M3 piece 13: the demo plays the game

**Edward** was waiting for it: "I never saw a proper flight in attract mode." He asked for it that morning ("make it a proper attract mode showing gameplay demo", flown by a "self-playing pilot", and "keep the demo/teaching mode as a secondary part of the attract mode") and gave the go for pieces 13 to 15.

**What.** Attract mode's demo is now the real game, flown by a pilot that aims, dodges, collects chips, changes formation and uses bombs. It opens in the next of four districts each time, with three lives that it can lose. The lessons follow for 30 s, then the top 10. PRESS START blinks over both. Watch demo and `?mode=demo` are as they were.

**Decided here (the agent's, for Edward to change):** *P10* and *P16* as planned. From the first measurement, in `pilotRules` (`src/attract-pilot.ts`): steadiness 1.5 in place of 0.5, which more than halved the changes of heading in Neon Port; and a bomb for three shots within 130 px in place of four within 90, which never came.

**Measured** (headless Chromium, stepped by hand, each stop's 45 s with the fly-in):

| Stop | Destroyed | Hits | Ships lost | Chips | Missile volleys | Bombs |
|---|---|---|---|---|---|---|
| Neon Port | 81 | 0 | 0 | 1 | 19 | 0 |
| Switchyard | 83 | 0 | 0 | 2 | 32 | 0 |
| Arc Reactor | 84 | 0 | 0 | 2 | 32 | 1 |
| Crown Gate | 95 | 1 | 1 | 5 | 31 | 1 |

The ship stayed inside its limits throughout, and the pilot takes about 0.03 ms a step on this machine. The ship lost at Crown Gate is to a Reaper's blade, which the pilot does not see; one loss is within the plan's two, so it was left.

**Simulated** (headless Chromium, 834 × 1112, at `?res=1`, stepped by hand): five rounds of title, demo, lessons, high scores and title, with the four districts in turn and then the first again, one page load, and nothing saved changed; a pilot that loses its last ship early is followed by the lessons, with no tally; a press in the lessons returns to the title, and the flight begun next is an ordinary one from the start. No page or console error. The smoke test now waits through the demo on every build and checks that it saves nothing. **Not played on the iPad.**

**Checks and review:** in the pull request.

**Not established:** whether it looks like someone playing, which is Edward's to judge; and its frame rate on the iPad.

**Next:** his look at the demo and the top 10, then the exit check (piece 12).

## 2027-01-02 · Edward on the demo: keep it moving, and the title between the two

**Edward**, after watching piece 13 (question tool): "I do think that the steering isn't quite human-like. I know that when I play, I'm constantly moving. I notice that the fighter tends to sit still often." He also asked for:

| His words | What becomes of it |
|---|---|
| The teaching demo should not "come right after gameplay in the attract mode. I think there should be a separation, probably the title screen" | Done here |
| "make a task to try to make the demo mode a little more realistic. Right now, the ship just sits there while it has tons of locks on enemies": the teaching demo. "For now, keep it as is" | [#272](https://github.com/meadestreet/surrender/issues/272); the lessons are unchanged |
| "come up with some title screen music from what I've given you so far. I'd like to have sound enabled in attract mode and music playing over the title screen and menus" | Three arrangements of Subsystem go to him in the chat first, as he prefers; then it is built |

**What.** The pilot flies in strokes, to one side and then the other of the enemy it is after, one after another without a rest. The round is now title 20 s, demo 45 s, top 10 8 s, title 20 s, lessons 30 s, and the title again.

**Measured** (headless Chromium, stepped by hand, 45 s at each stop). He was right about the sitting still:

| Stop | Time still, before | Longest rest, before | Time still, now | Longest rest, now | Destroyed | Ships lost |
|---|---|---|---|---|---|---|
| Neon Port | 66% | 8.7 s | 0% | none | 81 | 0 |
| Switchyard | 32% | 2.5 s | 0% | none | 97 | 0 |
| Arc Reactor | 32% | 2.0 s | 0% | 0.02 s | 99 | 0 |
| Crown Gate | 18% | 0.9 s | 0% | none | 83 | 1, to a Reaper's blade |

**Decided here (the agent's, for Edward to change):** where the top 10 goes, after the demo and not after the lessons; strokes of 38 to 76 px to each side; and any press starts the round again from the demo, not the lessons.

**Simulated** (headless Chromium, 834 × 1112, stepped by hand): five rounds in the new order with one page load and nothing saved changed; an early last loss goes on to the top 10; a press in the lessons returns to the title and chooses nothing, and the next presses move its menu. No page or console error. The `input-demo` trace, the lessons' flight, is identical to before. **Not played on the iPad.**

**Checks and review:** in the pull request.

**Next:** his pick of the title music.
