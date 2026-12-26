# Surrender

An original vertical arcade shooter built with Phaser, TypeScript, and Vite. The first playable encounter tests how it feels to sweep across the screen, dodge, and return to a firing lane on an iPad with an 8BitDo Lite 2.

Successful builds on `main` automatically rebuild the [public iPad preview](https://funkatron.github.io/Shmup/). Refresh after the Pages workflow succeeds and check the commit shown above the playfield.

## Flight demo and scoring

[Watch the flight demo](https://funkatron.github.io/Shmup/?mode=demo) to see a power-up collected in live combat. Follow the green ring from the carrier to its dropped chip. The fighter flies through the chip and demonstrates its new twin cannon before the repeating control lessons begin. The highlighted face button follows each lesson on the controller. **Play Surrender** starts a fresh scored flight. Every flight opens with a 2.6-second descent from a close side view to overhead.

Each collected chip earns 50 points. Scout, raider, frigate and carrier kills earn 100, 200, 400 and 500 points respectively. Defeating the Super Warden earns 10,000. The arcade display is traced into the playfield. Along the top are your score (**1UP**, or **DEMO** in the demo), the **HI SCORE**, the stage, and the hits taken. Along the bottom-left edge are the cannon (**P**, for the cannon and its pods), missile (**M**) and drone (**D**) levels, each with its pickup chip's letter and colour, with **+n** for reserve drones. The high score is the best this browser has flown, and the demo and invulnerable tune-mode flights don't set it. The score also appears on the pause panel.

## Play the crossing encounter

| Control or cue | What it does |
|---|---|
| On-screen controls | Slide on the left pad to steer in eight directions. Hold B for the cannon, Y for equipped missiles, or both. Tap X to cycle drone formations. |
| Touch and hold the playfield | Fires continuously. Drag away from the initial touch to steer. A shorter drag moves more slowly. Lift to stop, then touch anywhere to recenter. Tap Pause for flight stats. |
| Keyboard | For a desktop browser with no controller. Steer with the arrow keys or WASD. Hold Z, J or Space for the cannon and X or K for missiles. Tap C or L to cycle drone formations. E and Shift work the speed control on trial in tune mode. Tap P or Escape to pause. Tap H to hide or show the touch deck. When a button in the touch deck has focus, Space and Enter press that button and do not fire. |
| D-pad or left stick | Steer in eight directions at 210 logical pixels per second. Release to stop. |
| Start (+) | Press once to pause and see flight stats. Press again to resume. |
| B · bottom face button | Hold for eight continuous volleys per second. Start with one bolt. The first green chip adds a parallel bolt, the second adds a third parallel lane, and the third adds a fourth lane. The firing rate is the same at every level. |
| Y · left face button | Fire homing missiles. Each M pickup increases the salvo to 1, 2, 4 or 6 missiles, and each adds an outer layer to the fan. While the radar holds a lock, salvos also fire by themselves at the usual rate. The missile radar locks the enemies its pulse reaches and each salvo is shared among them; without a lock missiles fan out, then straighten and fly ahead. This is the same Y control shown on the deck and in the lesson diagram. |
| Cyan drone chip (D) | While you hold the cannon (B), all drones fire penetrating cyan-white lasers together twice per second, each in the direction it faces. Each cyan D pickup adds one drone up to four, including replacements after losses. |
| X · top face button | The drones are small batwings after the Navy's X-47B. Cycle Ahead → Defensive → Roll → Spread → Trailing → Free. The formation button does the same on touch. When you change formation, or gain or lose a drone, a strip of six small pictograms appears along the foot of the playfield for two seconds. It shows the formations in cycle order, with the current one lit and underlined. Ahead forms a forward line. Free pursues enemies and aims at them. Defensive forms a delta ahead of the fighter, point forward, and guards a circle 89 px in radius around the fighter, drawn as a faint ring. Its drones fire on their own, without the cannon, four times as often, with beams a fifth of the normal size, and turn three times as fast. A Defensive beam harms only enemy fire: it passes over enemies and buildings without damage and stops at the first shot it hits. They lock only enemy shots and missiles inside the circle, each marked with a lock circle and a red dashed line from its drone. A shot that gets within twice the fighter's hit radius sends the nearest drone to ram it. A ram costs that drone one hit, as any caught shot does, and Defensive drones catch shots from a wider radius. Roll orbits the fighter. Spread places drones on diagonals. Free and Defensive acquire targets and fire only at them. The other formations fire the way they face: Ahead and Trailing straight up, Spread along its diagonals (backward too, with four drones), and Roll outward as it orbits. Trailing follows the fighter’s movement history. Free drones can share a lone enemy. In Defensive formation, drones lock the hostile projectiles nearest the fighter first. The **Defensive** sliders under **Drone lasers** in the Tune panel set the circle, the volley rate, the beam size, the turn speed, and the ram distance and speed. A drone survives two hits. The third destroys it. Continuous contact with one hull counts once until separation. |
| A · right face button | Nothing in normal play. In tune mode it works the speed control on trial (see [Tune the flight](#tune-the-flight-and-read-the-route)): tap it to change gear, or hold it to slow down. On a keyboard, tap E or hold Shift. |
| Red wireframe ship | Crosses every five seconds. A direct hit produces a gold burst. |
| Orange scouts | Four formations cross each carrier pass. Each leader can fire a two-shot fan when it is at least 90 logical pixels from the fighter. A closer pass holds the fan so there is room to escape. Destroy the leader early to cancel its volley. Two higher formations arrive alongside the frigate in the second half. |
| Green cargo carrier | Enters from the right at the start and switches banks every ten seconds. Each new flight starts with the base cannon. Destroyed carriers drop the next cannon, missile, or drone chip that can still level up, skipping a track that is already full. Touch-and-hold fires all equipped weapons. Once the fighter has a missile chip, a radar cone reaches ahead of its nose and an arc pulses out through it from the nose. Each missile chip makes the radar reach further, spread wider and pulse faster: from 40% of the screen height, 20° wide and a pulse every 1.2 s at level 1 to 70%, 50° and 0.6 s at level 4. The pulse locks every enemy it passes over, and each volley is shared among the locked enemies; without a lock missiles fan out, then straighten and fly ahead. Missiles leave from rails under the wings, three a side, filling from the body outward. |
| Coral twin-tube frigate | Crosses above the raider and launches two pink missiles aimed at your position. Sidestep after launch to dodge. |
| Magenta diamond | A surviving target fires one second into its pass. The shot travels straight toward your position at launch. |

The touch deck has the D-pad on the left and Y, B and X on the right. Between them is a service row with **Pause**, **Sound**, **Hide controls**, **Tune** and **Full screen**. Under that row are the status hint, the build line and the **Watch demo** link. **Hide controls** removes the whole deck, and the playfield grows into its space. Tap the screen with three fingers, or press H on a keyboard, to bring the deck back. Connecting a controller hides the deck automatically; disconnecting restores it. The pause panel ends with the build line, so the build can be read with the deck hidden.

Press **Full screen** in the deck to give the game the whole screen without the browser's bars. The button then reads **Exit full screen**, and Esc also leaves full screen. On iPhone, Safari cannot make a page full screen, so the button does not appear there.

Every other carrier pass mirrors the raider and both scout flights too. Sound starts enabled. If Safari waits for interaction, tap the playfield or **Enable sound** once. The sound button remembers your mute choice on this browser. Scouts crack quickly and the carrier breaks up with a longer, lower thud. A red-orange and blue fringe briefly splits around each wreck. Tap **Sound on** to mute.

To try the dodge, let the target fire first. Move across the diamond’s path, then hold fire and sweep back into position. A hit on your ship flashes and makes a short, crunchy low strike. Play continues. A cockpit voice says “Lock” when the missile radar acquires its first target and names the drone formation when you change it. A rising four-note chime marks chip collection, held fire gives a rapid cannon report, each missile volley launches with a rising exhaust roar, and the Warden winds up audibly as its aim traces appear.

Each weapon caps at level 4. With level-four cannon and missiles and four active drones, every additional chip banks one reserve drone. When a drone is destroyed, a reserve launches at full health. Pause to see the reserve count. The pause panel shows all three levels and counts individual bolts and missiles that hit out of all projectiles fired. Destroyed includes Wardens. The Wardens count includes each patrol Warden and the Super Warden. Chips and incoming projectile hits count each contact. A new page load starts a fresh flight.

The voice clips in `src/voice/` are generated, not recorded. To change or add a line, edit `scripts/generate-voice.sh` and run it with the public-domain LJSpeech Piper voice; the script's header lists what it needs.

### Compare the parallax

Violet folds scroll at 18 logical pixels per second, the blue canyon walls at 70, and the projecting ledges at 148. Try following the green chip while the scouts cross. Can you glance up at a target and find your ship and the incoming diamond again? Both previews run the same encounter. [With parallax](https://funkatron.github.io/Shmup/) · [Without the extra terrain layers](https://funkatron.github.io/Shmup/?parallax=off)

### Compare the bridge

A dim blue truss travels with the canyon floor about once every nine seconds. Hold fire and sweep sideways as it passes beneath the ship. Watch the gaps between your yellow bolts and the magenta incoming diamond. Use the same maneuver in both previews. [With the bridge](http://127.0.0.1:4273/) · [Without the bridge](http://127.0.0.1:4273/?bridge=off)

## Run on Raiden and play on iPad

1. **Build.** Use Node 24, npm, and a checkout of the branch you want to play. From the checkout run `npm ci && npm run build`.
2. **Start the preview.** Leave this running in a terminal or tmux window on Raiden.

   ```sh
   npm exec -- vite preview --host 127.0.0.1 --port 4173 --strictPort
   ```

3. **Connect the iPad.** In Termius, start a **Local** forwarding rule with bind address `127.0.0.1`, local port **4273**, your saved Raiden SSH host, and destination `127.0.0.1:4173`. Open the preview in Safari, connect the Lite 2 over Bluetooth, and press a face button. [Open the iPad preview](http://127.0.0.1:4273/)
4. **Try a change.** In a second shell on the same branch, run the line below, then refresh Safari. Compare the printed commit with the one above the playfield. The UTC timestamp identifies the individual build, including rebuilds of the same commit.

   ```sh
   git pull --ff-only && npm run build && git rev-parse --short=7 HEAD
   ```

If Safari cannot connect, check `curl http://127.0.0.1:4173/` on Raiden. If that returns the flight-test HTML, check that the Termius rule is running and Safari is using port **4273**. Restart the preview process after changing its server configuration. For local development with automatic reloads, run `npm run dev` and open the URL Vite prints.

## Project notes

[Agent log and design references](agents/log.md) · [Contributor instructions](AGENTS.md)

Before opening a PR, run `npm run lint`, `npm run format:check` and `npm test`; CI runs the same checks. `npm run format` applies Prettier. Refactors that should not change behaviour are checked with seeded flight recordings: run `npm run trace -- record before` on the base commit, make the change, run `npm run trace -- record after`, then `npm run trace -- compare before after`. Each recording steps the game in fixed frames in headless Chromium. Most fly 40 s from the start of a district; two cross from the Neon Port into the Switchyard (130 s) and from Crown Gate (90 s), through the retreat, into the Super Warden. The input recordings log the fighter's position under each control; the flight recordings log enemy shots, drones, beams, the score, calls on the lock overlay, the stage ink (ground shadows, blades and health bars), the Super Warden's meter and beam ink, and missile and pickup ink, and every visible object on screen every tenth frame, which covers the fighter and the enemies; recordings go to `tools/trace/out/`, which git ignores. Playwright is not a project dependency; if it is missing, run `npm install --no-save playwright && npx playwright install chromium`. To skip the one-time reformat in `git blame`, run `git config blame.ignoreRevsFile .git-blame-ignore-revs` once.

The same tool prints a combat summary: `npm run trace -- summary`. It flies each of the five districts from its practice link, and the Super Warden, with every weapon at level 1, at level 2 and at level 4, once with a fighter parked where it arrives and once with one weaving side to side, both holding the cannon and missile buttons. For each flight the table gives the most enemy shots in the playfield at once, the hits the fighter took, the drones left, and how long each patrol Warden or the Super Warden lasted. After each of those times comes `@` and the drones flying when the target arrived, then `-` and the drones left when the fight ended where some were lost: `5.5@4-2` is 5.5 s that began with four drones and ended with two. Pickups are removed as they drop, so a loadout never grows and lost drones are not replaced. Drones are at the loadout's number only at the start, and even the first Warden of a district can be fought with fewer or none. A district row flies the whole district. The Boss row ends when the Super Warden is destroyed, so its seconds cell shows the limit (`<=240`) and its peak and hits cover fewer seconds than a district's, and a different number for each loadout. The table's header states all of this. These are simulated numbers from a scripted fighter, not playtest results. A seed can follow the command (the default is 777) and is printed in the header, but the game's combat uses no randomness today: the seed moves only explosion debris and sound, so every seed prints the same table and each cell is a single sample with no spread. To see a spread, vary the weave's reach or where the fighter parks, not the seed. The table goes to stdout and is the same on every run of one commit; the 36 flights take about a minute.

## Render sharpness

The playfield keeps 360 × 480 game coordinates, but the canvas is drawn at a whole multiple of that size to match the screen's device pixels, up to ×4 (1440 × 1920 on an iPad in portrait). The build line in the touch deck shows the multiple, for example `render ×4`. Add `?res=1`, `?res=2`, `?res=3` or `?res=4` to compare sharpness and smoothness on the device; `?res=1` is the old rendering.

## Tune the flight and read the route

Press **Tune** in the touch deck to open the tuning panel. On a link without `?tune`, the button first restarts the flight in tune mode, keeping the link's other options, and then opens the panel. You can also open a link with `?tune` directly (for example `https://funkatron.github.io/Shmup/?tune`). **Your fighter** sets the cannon level (1–4), missile level (0–4) and number of drones (0–4) that every flight starts with. It also has an **Invulnerable** switch: hits still flash and count in the debrief, but cost nothing (today that is the valley's terrain-hit score penalty). Fighter changes apply at once, even mid-flight. Add `?loadout=max` to any link, with or without `?tune`, to start with everything at level 4, for example `?encounter=boss&loadout=max`. Folded under **Your fighter**, **Fighter** holds the fairness trials, which also apply at once. **Enemy shots hit within** sets how near a shot must pass to hit (16 px in normal play); buildings keep their own distance. **Speed control** is 0 for off, 1 for gears or 2 for hold to slow. In gears, each tap of A or E steps from the middle speed to the high one, the low one and round again, and the playfield shows `SPEED 1 OF 3` for a second. The gear in use stays at the bottom right of the playfield, for example `SPEED 2`. In hold to slow, the fighter flies at half speed while A or Shift is held. Both speeds have sliders. **Weapons** holds every slider from the weapons tool, folded under **Missiles**, **Cannon** and **Drone lasers**; these also apply at once and are saved with the rest. The **Show hit areas** switch outlines what the collision code tests while you play: the fighter's hit circle and movement limits, each drone's circle (wider in Defensive), the pickup reach around a chip, enemy hit boxes, enemy shots, and valley building footprints.

**Enemy behavior** holds the enemy behavior tool's sliders for each enemy moved out of the main game file so far (today the **Scout flights**, the **Raider**, the **Carrier**, the **Frigate**, the **Striker squadron**, the **Stalkers**, the **Reapers**, the **Roof guns**, the **Warden patrol** and the **Super Warden**); like the other enemy sliders, they apply when you restart the flight. The enemy sliders set each enemy's size, its speed (a multiple of its designed speed) and the pass on which each type joins, in the opening and after the valley fly-in. Values are saved on that device and apply when you choose **Restart with these values**. **Copy values** copies a short text block listing what changed and the build, ready to paste in chat; **Reset to defaults** clears it. Until you press **Tune**, a link without `?tune` or `?loadout=max` always flies the defaults.

With `?tune`, the build line also shows a frame meter, for example `58 fps · 41 ms`: frames drawn in the last second and the slowest of them. **Copy values** adds the flight's slow moments, each second with a frame of 34 ms or more, joined into spans with their route time and district.

The [route timeline](https://funkatron.github.io/Shmup/timeline.html) (`timeline.html`) lists who flies in each 10-second pass, using the join passes saved on that device. `npm run timeline` prints the default timeline as a markdown table.

The [controller test](https://funkatron.github.io/Shmup/controller.html) (`controller.html`) shows what the browser on that device reports for the connected controller: its name, every button number and whether it is down, the stick values, and what the game uses each number for today. Its guided pass asks for the bottom, right, left and top face buttons, L, R and Start in turn and records the number each arrives as. **Copy report** copies the result to paste in chat. Browsers do not all number a controller's buttons the same way, so this is how to check one before trusting the button names in the controls table. The game goes by position, except for controllers listed by name in `src/actions.ts` as numbered by their printed letters: today that is any controller reporting the name `Pro Controller Extended Gamepad`, measured with the 8BitDo Lite 2 on the iPad.

## Design tools

Three tools run as pages in chat. All three start from the game as it is, and nothing changes in the game until you press **Copy changes** in a tool and paste the text in chat.

- **[Level timing](https://claude.ai/artifact/CkUQC69J46PyHjN8mcM3he):** the stage's chronology on a timeline and in a list: when districts and valley buildings enter and leave, and when enemies and missile curtains arrive. Add, edit and remove entries.
- **[Enemy behavior](https://claude.ai/artifact/ELczmtvsBb2hKhoCP4DxKw):** every enemy, with a live preview in the 360 × 480 play area above sliders for its size, hit points, base speed, flight path and attacks. While a slider has focus, the preview draws what it measures: a height from the top edge, a reach either side of a centre line, a fan around the line to your fighter. The Reapers fly alone, as in the Lower Valley, or as the Crown Gate twins. **Load values from the game's Tune panel** takes the text from the game's **Copy values** and shows the enemies as they flew in that run.
- **[Weapons](https://claude.ai/artifact/8zn78bcZkWFaqsnp3PYhbM):** the fighter's missiles, cannon and drone lasers, each fired on a loop at a target you choose at weapon levels 1 to 4. Sliders set each weapon's rate, speed, damage and shape: the missiles' volley, flight, homing and exhaust; the cannon's fire rate, bolt speed and barrel spacing; and the drone lasers' volley time, beam speed and length. On the drone page, **Formation** switches between a fixed row and Defensive, which flies the game's Defensive drones against the incoming enemy shots or missiles you choose and counts what they stop.

The **Surrender workshop** page holds all three behind buttons along its top; each tool keeps its place while you visit another. `npm run tools` builds it into `tools/dist/workshop/` as a page plus one file per tool, published together.

The published pages are snapshots of one build. After the game changes, run `npm run tools` to rebuild them into `tools/dist/`, then republish them. The source is in `tools/`, and `scripts/build-tools.mjs` reads the route's events and bundles the game's art and missile rules from `src/`.

## Movement reference

The [Musha Aleste flight study](docs/musha-aleste.md) breaks down Edward’s Stage 1 reference clip and explains how scroll landmarks, forward fire and drone formations affect the feel of a sweep.

### Compare pitched explosions

The player bolt makes a short descending zap. The aimed raider round has a longer rising cue. Scouts and raiders explode one octave down, carriers two octaves down. Each explosion has two damped echoes. For an A/B comparison, use `?pitch=0&echo=off` for the original explosion mix, or set `pitch=-12` or `pitch=-24` to use one pitch across all hulls.

The live weapon rules are in the controls above. The [power-up design study](docs/power-ups.md) keeps the references and the earlier carrier experiment.

Fly over a procedurally laid-out neon district. Rooftops and service streets pass under the fighter, growing in perspective toward the bottom. The parallax switch also controls the city.

## Stage 1 · Glass Meridian

[Stage storyboard](docs/glass-meridian.svg) · [Play the stage](https://funkatron.github.io/Shmup/) · [Practice the valley](https://funkatron.github.io/Shmup/?encounter=valley) · [Practice the Super Warden](https://funkatron.github.io/Shmup/?encounter=boss)
City blocks keep their landmarks as they scroll. At district boundaries, the next district enters from the top while the previous district passes beneath the fighter. [Four terrain frames](docs/meridian-overflight.svg)
Each district border has an eleven-second approach and exit combined. Twin conduits carry the changing district colors while local landmarks fade along the crossing.
Dock cranes shuttle and lift containers, rail carts follow the diagonals, and reactor spokes rotate. Fly beneath bridges and Crown Gate trusses. The overhead structures are scenery and deal no damage.

### District backgrounds

Each district now has a redrawn background in the filled style of the newer enemies: a water channel and container quays in the Neon Port, tracks and sheds in the Switchyard, rock terraces in the Lower Valley, domes and cooling towers at the Arc Reactor, and fortress walls under a gate arch at Crown Gate. Each scrolls in three layers for parallax: a deep layer seen through the lane (the harbour floor, the streets under the rail viaduct, the river at the bottom of the gorge, the coolant trench, the lower town), the district itself, and dark haze drifting high above it with silos, water towers, rock spires, exhaust stacks and spired towers at the edges. Things move in every district: tugs and ferries with wakes, a crane running containers out over the water, freight trains both ways, signal lamps changing, traffic on the streets below, the river's current, power racing along the reactor conduits and coolant through the trench, sentries with lanterns on the walls, flapping banners and searchlights sweeping the plaza. They are the default. Add `?backgrounds=old` to see the earlier traced city. Add `&encounter=` with a district name to start there. [Art board](https://claude.ai/artifact/U5kKqynVqtbNpg1B8ydxoN)

[Neon Port](https://funkatron.github.io/Shmup/) · [Switchyard](https://funkatron.github.io/Shmup/?encounter=yard) · [Lower Valley](https://funkatron.github.io/Shmup/?encounter=valley) · [Arc Reactor](https://funkatron.github.io/Shmup/?encounter=reactor) · [Crown Gate](https://funkatron.github.io/Shmup/?encounter=crown) · [Old city, for comparison](https://funkatron.github.io/Shmup/?backgrounds=old&encounter=reactor)
Watch the outer pavements for walking pairs. Cars and longer delivery trucks travel in opposite directions along the central avenue.

The route lasts **7:20 before the Super Warden**. It builds up over the twelve-pass Neon Port: the first two passes send only small scout flights, then the carrier, raider, frigate and strikers join a pass or two apart, and the full script starts 90 seconds in, three passes before the Switchyard. Which enemies fly in each 10-second pass is set in `src/encounters.ts`. In the Lower Valley, the camera orbits the fighter during a combat-free fly-in as it pitches down, increases thrust, and accelerates toward street level. Steering returns 1.5 seconds before the first rooftop enters, and weapons come back as the rooftop run begins. Combat ramps up again: the Reaper arrives first, over light scouts, then the stalkers and roof guns join, then the full script. Steer through the gaps between the amber roofs and pylons. The roofs block enemy ships, projectiles, and drone beams. Each obstacle hit costs 250 points (down to zero), counts once, and appears under **Terrain hits** on the pause panel. Towers and hangars can be shot down: each takes 50 damage (a cannon bolt deals 1, a missile 3, a drone beam 2), then sags into the street over about 0.8 seconds and leaves rubble you can fly over. A tower scores 500 and a hangar 300; roof guns on a fallen tower fall with it and score as destroyed. Pylons stay solid. Valley practice starts at the descent and continues through the rest of the stage.

| Flight time | District | What to watch |
|---|---|---|
| 0:00–2:00 | Neon Port | Magenta dock cranes and moored ferries. Collect carrier chips to build your loadout. |
| 2:00–3:20 | Switchyard | Crossed rails mark the first missile curtains. Amber-pink chevrons announce occupied lanes 850 ms before launch. |
| 3:20–4:40 | Lower Valley | Descend for ten seconds, weave between towers, hangars, and energy gates, then climb out. A gate is two white spires with a field of forking lightning between them; it cannot be destroyed, and the whole glowing field hits you. Enemy flights break up if they strike a roof. |
| 4:40–6:00 | Arc Reactor | Concentric cyan reactor rings pass beneath double-arc scout runs. Three curtains per pass move the opening across the screen. |
| 6:00–7:20 | Crown Gate | Gold crowns on blue trusses, mirrored flights and the last carriers. At 6:50 two Reapers arrive together, one on each side, and strike in turn. Ships break away for the final three seconds. |
| 7:20 onward | Super Warden | Twin emitters fire aimed fans. Below two-thirds hull the boss alternates fans and curtains. Below half hull a sweeping beam joins them, and volleys come faster as the hull falls. |

The rotating crown surrounds a 1000-HP hull. Damage cracks persist at quarter-hull intervals. Defeat the boss to bank 10,000 points and see the final score. **Fly again** starts a fresh run with the same link options, such as the encounter and loadout. On a controller, press the cannon button or Start; on a keyboard, press Enter.

Patrol Wardens enter twice each in Switchyard, Arc Reactor, and Crown Gate. Each has 100 HP and flashes pale on impact. The other enemies fear a patrol Warden: while one is on screen they keep at least 110 px from its centre and hold fire within 160 px, roof guns included, and no missile curtain falls (a curtain due then is skipped). The **Fear** sliders under **Warden patrol** in the Tune panel set these distances and how quickly enemies start and stop keeping away. The Super Warden is 30% larger and growls again as its armor breaks.
