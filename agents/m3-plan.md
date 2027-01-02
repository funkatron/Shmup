# M3: shell and session flow

**Tier: Standard.** Written 2026-12-31 for `main` at `31cf7c0`. **Status: Edward played pieces 6 and 7 on 2026-12-31: "They're right". Edward said go for pieces 1 to 5 on 2026-12-31. Pieces 1 to 11 are built; he said go for 6 and 7 the same day. He said go for pieces 8 to 12 after playing them ("Go: pieces 8 to 12"). Pieces 13 to 15, a self-playing demo and a top 10 with initials, were added on 2027-01-01 and wait for his go. The exit check, piece 12, now comes after them. He played it for pieces 1 to 11 on 2027-01-01: "It's good".** Piece 15 followed 14 on the same day. The newest handoff is [handoff-2027-01-01-m3-3.md](handoff-2027-01-01-m3-3.md). Where a choice is the agent's own, it is marked *proposal* and listed in the table below for him to change.

M3 is the milestone in section 6 of [game-review-2026-12-25.md](game-review-2026-12-25.md), widened by the roadmap's "Title screen, menus and attract mode" (Edward, 2026-12-25). M2 ([m2-plan.md](m2-plan.md)) is closed.

## Goal

With only the Lite 2: title, play, lose or clear, tally, title, play again, without the page reloading. The title has Options and a Test menu, and left alone it runs attract mode. Playtest links still open the encounter they name.

```
          idle 20 s                     Start
 TITLE ─────────────▶ ATTRACT ◀──┐   ┌────────▶ STAGE CARD ─▶ FLIGHT ◀─▶ PAUSE MENU
   ▲  ◀── any press ── (2 demos, │   │                          │
   │                    top 10) ─┘   │                  lost or cleared
   ├── OPTIONS ── CONTROLS           │                          ▼
   ├── TEST (practice, tools)        └──── play again ──────  TALLY
   └────────────────────── title ◀──────────────────────────────┘
```

## Out of scope

- New gameplay, enemies, waves, scores or tuning (M4).
- A second stage, a stage-select screen, difficulty levels, an ending or credits (M5, M6).
- A localization mechanism. Strings stay together per module (AGENTS.md section 9).
- Agreeing the keyboard map (issue #49). New menu keys are added beside today's.
- Redesigning the touch deck (roadmap phase 8). Menus only gain taps.
- Recorded flights in attract mode, and a high score list shared between devices.
- The marketing site.

## What Edward has decided

| Subject | Decision | When |
|---|---|---|
| Title screen, menus, attract mode | Wanted, as planned work | 2026-12-25 |
| Continues | Unlimited by default; "Options screen would let us change that" | 2026-12-26 |
| Controls screen | "Building in the controller maps so that you can see what keys to hit" | 2026-12-28 |
| Options menu | Sound levels, continues, lives at the start, a controls screen | 2026-12-31 |
| Test modes | "All in one Test menu on the title" | 2026-12-31 |
| Attract mode | Title, demo flight and high score in turn; the demo keeps its lessons | 2026-12-31 |
| Title design | "I like A the most. I would integrate B, comma, and add drones, and blink each call out for 3 seconds. When the call out blinks, the corresponding feature is shown in action." | 2026-12-31 |
| The long debrief | "Keep it behind a Details choice" | 2026-12-31 |
| Pause | "I would only show tally at the end. When pausing, show paused in text on the game screen and let it fade out after 3 seconds. That way people can see the paused game and maybe take a screenshot. when paused, the user can still change their speed and drone options." | 2026-12-31 |
| The fighter's drawing | "in the technical blueprint image, increase the detail of the fighter. After we see it, consider putting it in the game." | 2026-12-31 |
| The second-round title | "Yes, build this", and then: "I like the style of the menu from B. Let's use that in A." | 2026-12-31 |
| The detailed fighter | On the title only, for now | 2026-12-31 |
| Leaving a flight | "Hold start for 2 seconds and a menu opens." | 2026-12-31 |
| A real demo | "add one more task to M3 to make it a proper attract mode showing gameplay demo." Of four kinds he chose "Self-playing pilot": it "aims, dodges and uses missiles, drones and bombs in the real game". The lessons stay under Test, Watch Demo | 2027-01-01 |
| Lessons in attract mode | "keep the demo/teaching mode as a secondary part of the attract mode." So attract mode shows both: the pilot's demo, then the lessons | 2027-01-01 |
| High score list | "add a proper high score list of the top 10 scores" | 2027-01-01 |
| Initials | "allow entering 3 characters for high scores. As attribution." | 2027-01-01 |
| The list before anyone has played | "Ten preset scores", with his current high score added | 2027-01-01 |
| Playtest links and the list | "No, title flights only" | 2027-01-01 |
| Told to him, no objection | Links with an encounter or loadout skip the title; screens are drawn in the playfield; the title asks for a tap or key while sound is locked | 2026-12-31 |

**Still his to decide:** the go for pieces 13 to 15, *P10* to *P16*, then the exit check (piece 12). The music while paused, asked with piece 10: "Play on, quieter" (2027-01-01).

## Proposals in this plan (the agent's, for Edward to change)

| # | Proposal |
|---|---|
| P1 | Options has two sound sliders, **Music** and **Effects**, each 0 to 200% in steps of 10, and **Sound** on or off. Effects scales every sound but the music together. The five separate levels stay in Tune. |
| P2 | In a menu, the cannon button (B on the Lite 2) or Start chooses, and the bomb button (A) goes back. The debrief already chooses with B and Start. Keys: Enter, Space or Z choose; Escape or Backspace go back. |
| P3 | **Lives at the start** runs 1 to 5, default 3. A flight started with more than 3 does not set the high score. **Continues** runs 0 to 9 or unlimited, default unlimited. |
| P4 | With `?tune`, the Tune panel's Survival and Sound values win over Options, as they do over the defaults today. |
| P5 | Test menu items: **Practice** (pick a district or the Super Warden, and the starting or full loadout), **Watch demo**, **Controller test**, **Tune**, **Route timeline**. Practice, Tune and the two tool pages open by address, so they reload the page exactly as today's links do. |
| P6 | Attract timing: the title waits 20 s, the demo flies 45 s, the high score shows 8 s. Any button, key or tap returns to the title. It is silent until sound is unlocked. |
| P7 | The stage card reads **STAGE 1** and **GLASS MERIDIAN** during the 2.6 s fly-in. A continued run's card names its district. The demo and practice links show none. |
| P8 | **Changed by Edward, 2026-12-31:** a tap of Start pauses with only the word PAUSED; holding Start for 2 s opens the menu. See piece 10. The menu's rows are still the agent's: the pause menu is **Resume**, **Options**, **Quit to title**. Quit asks **Quit - No / Yes**, with No first. The flight also pauses itself when the controller disconnects or the page is hidden. |
| P9 | After a title-started flight the choices are **Continue** (lost only), **Play again** and **Title**. A flight from a playtest link keeps today's **Fly again**, which reloads the same link. |
| P10 | **The demo's flight:** each showing opens in the next of four districts (Neon Port, Switchyard, Arc Reactor, Crown Gate; the valley's walls are left for later), at cannon 3, missiles 3 and two drones, with three lives and the two bombs every run starts with. It can be hit and can lose ships, as a player can. It ends after 45 s, or when its lives are gone. PRESS START blinks over it. |
| P11 | **The preset list** runs from 100,000 down to 10,000 in steps of 10,000, under made-up initials. |
| P12 | **The score he has already saved** joins the list as `YOU`, since nobody's initials were asked for when it was set. |
| P13 | **A flight enters the list when it ends**, not as it scores. Quitting to the title, or closing the page in mid-flight, enters nothing. Today the high score is saved as it rises, so a quit flight keeps it: this is a change. |
| P14 | **A tie** ranks below the score that was there first. **HI SCORE** on the title and in a flight is the list's first score, or the flight's own once it passes that. |
| P16 | **Changed by Edward, 2027-01-02:** title 20 s, demo 45 s, top 10 8 s, title 20 s, lessons 30 s. It was: title 20 s, the pilot's demo 45 s, the lessons 30 s, the top 10 for 8 s, and round again. The lessons are today's teaching flight, unchanged. PRESS START blinks over both. |
| P15 | **Initials** are three of A-Z, 0-9, `.`, `-` and a blank, starting from the last ones entered (`AAA` the first time). Up steps forward, A to B. There is no time limit and no word filter: the list is private to the device. |

## What the code does today (read at `31cf7c0`)

| Fact | Where |
|---|---|
| One Phaser scene, `FlightScene`, given to `new Phaser.Game({ scene: FlightScene })`. Phaser auto-starts the first scene in the list (`autoStart: i === 0`). | `src/main.ts` 2652; `node_modules/phaser/src/scene/SceneManager.js` 170 |
| The trace, density and smoke tools reach the flight as `window.__game.scene.scenes[0]` and open addresses with `encounter=` or `mode=demo`. | `tools/trace/trace.mjs` 57-74, 120-145; `tools/trace/density.mjs` 46-53; `tools/smoke/smoke.mjs` 44-49 |
| A continue restarts the scene with `this.scene.restart({ run, from })`; `init(data)` makes a new run when none is handed over. | `src/main.ts` 558-561, 1541-1549 |
| **Fly again** and **Start over** are a link, `#again`, to `flyAgainHref(location.search)`: the page reloads. The demo ends with `location.reload()`. | `src/handlers/boss-handler.ts` 427-429; `src/fly-again.ts`; `src/main.ts` 1523-1526 |
| The demo is chosen once, from the address: `demo = ...get("mode") === "demo"`. | `src/main.ts` 301 |
| The debrief (`#result`) and the pause statistics (`#stats`) are page elements. | `index.html`; `showDebrief` in `src/handlers/boss-handler.ts` 422; `showStats` in `src/main.ts` 2078 |
| Sound, survival and other tuned values apply only with `?tune`. | `src/main.ts` 205-212 |
| Sound unlocks on `pointerdown`, `pointerup`, `touchend`, `click` or `keydown`, never on a controller press. Each `FlightScene` owns its `CombatAudio`. | `src/impact.ts` `attach`; `src/main.ts` 527 |
| The lettering has A-Z, 0-9, `+ - >` and five marks. `:` `'` `*` `^` `@` are already the drone pips, a life and a bomb. | `src/vector-font.ts` |
| Saved keys live in `saveKeys`; new ones are `surrender.<name>.v1`. | `src/save.ts` |
| Button numbers by controller, and `padHolds(pad, action)`. `flyAgain` is `pad: [0, 9]`. | `src/actions.ts` |

## Ground rules for every piece

1. One piece is one PR. `npm run format:check`, `lint`, `typecheck`, `test`, `build`, `smoke` and `density` pass.
2. **Traces.** Every piece but 8 must leave all recordings identical: `npm run trace -- compare` against a clean worktree of `main`. `FlightScene` stays `scenes[0]` on every address the tools open (piece 3).
3. A new test fails first, for the intended reason. Mock only the browser: storage, the clock, the gamepad.
4. Screens are checked in headless Chromium at 834 × 1112 with screenshots, and reported as simulated, apart from anything Edward played.
5. Significant pieces (3, 4, 5, 8, 9, 10) get an independent review agent before merging. Merge when CI is green; confirm the deployed commit.
6. Each piece ends with a clickable playtest link and a multiple-choice question. Edward's notes take priority over the next piece.
7. Every string a player reads sits in one `strings` object per module, whole, never joined from parts.
8. Every menu works three ways: controller, keyboard and touch. A row's touch area is at least 22 playfield px high, about 44 CSS px on the iPad, where a playfield pixel is about 2 CSS px (read off a screenshot at 834 × 1112 with the touch deck showing, where the playfield is about 720 CSS px wide; measure it in piece 5).

## Order

| Piece | What | Changes play | Size |
|---|---|---|---|
| 1 | Built. Lettering: `.` `/` `%` `<` | No | S |
| 2 | Built. `src/menu.ts`: a menu as pure functions, and its buttons | No | M |
| 3 | Built. Two scenes, and which one starts | No | M |
| 4 | Built. Options: saved values that apply in normal play | Yes | M |
| 5 | Built. The title screen and its sound gate | Yes | M |
| 6 | Built. Options screen and Controls screen | Yes | M |
| 7 | Built. Test menu | Yes | S |
| 8 | Built. Stage card | Yes (draws only) | S |
| 9 | Built. Tally, and leaving a flight without a reload | Yes | L |
| 10 | Built. Pause: the word PAUSED, speed and formation while paused, and a menu on a 2 s hold | Yes | M |
| 11 | Built. Attract mode | Yes | M |
| 13 | The demo plays the game: a self-playing pilot in attract mode | Attract mode only | L |
| 14 | Built. The top 10 high scores | Yes | M |
| 15 | Built. Three initials for a high score | Yes | M |
| 12 | Last. Edward's exit check, README, CHANGELOG | No | S |

The exit check keeps its number, because the log and the handoffs name it as piece 12. 15 needs 14; 13 stands alone.

---

### Piece 1. Lettering

**Files.** `src/vector-font.ts` (changed), `src/vector-font.test.ts` (changed).

**Change.** Add four entries to `glyphs`, each on the 6 × 10 grid:

- `"."`: `[[2.5, 9, 3.5, 9, 3.5, 10, 2.5, 10, 2.5, 9]]`
- `"/"`: `[[6, 0, 0, 10]]`
- `"%"`: `[[6, 0, 0, 10], [0, 0, 2, 0, 2, 2, 0, 2, 0, 0], [4, 8, 6, 8, 6, 10, 4, 10, 4, 8]]`
- `"<"`: `[[5, 0, 1, 5, 5, 10]]`

Do not reuse `:` `'` `*` `^` `@`: `src/arcade-display.ts` draws them as pips and marks.

**Tests.** `hasGlyph` is true for each new character. Every stroke of every glyph stays inside x 0 to 6 and y 0 to 10, except the documented `@` (its bar runs -0.5 to 6.5).

**Done when.** `npm test -- vector-font` passes, and the traces are identical.

### Piece 2. A menu as pure functions

**Files.** `src/menu.ts` (new), `src/menu.test.ts` (new), `src/actions.ts` (changed), `src/actions.test.ts` (changed).

**`src/actions.ts`.** Add to `actionMap` (*P2*):

```ts
menuConfirm: { pad: [0, 9], keys: [] },
menuBack: { pad: [1], keys: [] },
```

`padButtons` already maps these by controller. Nothing in the flight reads them. **As built:** their keys are `menuKeys` in `src/menu.ts`, not here. `keyRole` (`src/keyboard.ts`) gives each key one action, so listing Space, Z and Escape here would have taken them from the cannon and from pause.

**`src/menu.ts`.** No Phaser, page or storage.

```ts
export type MenuRow =
  | { id: string; label: string; kind: "action" }
  | { id: string; label: string; kind: "value"; value: string; atMin: boolean; atMax: boolean };
export type MenuPress = { up: boolean; down: boolean; left: boolean; right: boolean; confirm: boolean; back: boolean };
export type MenuEvent =
  | { kind: "move"; index: number }
  | { kind: "choose"; id: string }
  | { kind: "change"; id: string; step: -1 | 1 }
  | { kind: "back" };

/** What is held now, from the controller, the held keys and a touch on a row. */
export function menuHeld(pad: PadInput | null | undefined, keys: ReadonlySet<string>): MenuPress;
/** Turns held buttons into presses: a fresh press at once, then a repeat after 0.4 s and every 0.12 s for directions only. */
export function stepMenuInput(state: MenuInputState, held: MenuPress, seconds: number): MenuPress;
/** Applies one frame's presses. Up and down stop at the ends, as `moveChoice` does. */
export function stepMenu(rows: readonly MenuRow[], index: number, press: MenuPress): { index: number; events: MenuEvent[] };
/** The row under a point, from the rows' layout, or undefined. */
export function rowAt(layout: readonly { y: number; height: number }[], y: number): number | undefined;
```

- `menuHeld` uses `padHolds` and `padDirection` (`src/steering.ts`) for the controller, the steering keys of `actionMap` for directions, and `menuKeys` for choosing and going back. Touch is the caller's: a tap on a row chooses it (`rowAt`).
- **As built:** `MenuInputState` comes from `newMenuInput()`, and `stepMenuInput` changes it in place.
- A new `MenuInputState` starts with every button counted as held, so the press that opened a menu chooses nothing in it. This is the rule `flyAgainHeld` follows today.
- Left and right on an `action` row do nothing. Confirm on a `value` row does nothing.

**Tests.** Stops at both ends; a held direction repeats at 0.4 s and then each 0.12 s; confirm and back never repeat; a button held when the menu opens is ignored until released; `change` is not sent past `atMin` or `atMax`; `rowAt` returns undefined between and outside rows.

**Done when.** `npm test -- menu actions` passes; traces identical.

### Piece 3. Two scenes, and which one starts

**Files.** `src/start-mode.ts` (new), `src/start-mode.test.ts` (new), `src/title-scene.ts` (new, a stub here), `src/main.ts` (changed).

**`src/start-mode.ts`.**

```ts
export type StartMode = "title" | "flight" | "demo";
/** Which screen an address opens. Any of `encounter`, `loadout` or `tune` opens the flight; `mode=demo` opens the demo. */
export function startMode(search: string): StartMode;
export const sceneKeys = { flight: "flight", title: "title" } as const;
```

**`src/main.ts`.**

- `FlightScene` gets `constructor() { super(sceneKeys.flight); }`.
- `init(data: { run?: RunState; from?: ContinuePoint; demo?: boolean })` sets `this.demo = data.demo ?? startMode(location.search) === "demo"`. The field initialiser at line 301 goes.
- The game's scene list is `startMode(location.search) === "title" ? [TitleScene, FlightScene] : [FlightScene, TitleScene]`. Phaser starts the first. So the tools, whose addresses all carry `encounter=` or `mode=demo`, still find the flight at `scenes[0]`.
- `CombatAudio` becomes one instance for the page: `const combatAudio = new CombatAudio()` at module level in `src/main.ts`, handed to both scenes. `FlightScene.combatAudio` reads it. `attach` is still called from each scene's `create()` and detached on its shutdown, as now.

**`src/title-scene.ts`, stub.** `create()` draws the word SURRENDER with `textSegments` and starts the flight on any `menuConfirm` press: `this.scene.start(sceneKeys.flight)`.

**Risk, check first.** Module-level state in `src/main.ts` that a second flight in one page load would inherit: `playtest`, `applyPlaytest`, `redrawHitAreas`, `frameMeter`, `tunePanel`. List each with what resets it. A continued run already restarts the scene, so most are safe; record the list in the PR.

**Tests.** `startMode`: empty search is title; `?encounter=yard`, `?loadout=max`, `?tune`, `?tune=open` are flight; `?mode=demo` is demo; `?res=1` alone is title; `?mode=demo&encounter=port` is demo.

**Done when.** Traces identical. In headless Chromium, `/` shows the stub and Enter starts a flight with no page load (`performance.getEntriesByType("navigation").length === 1`); `/?encounter=yard` opens the flight directly. `npm run smoke` gains a third flight: `/` then Enter, 30 frames, no error.

### Piece 4. Options that apply in normal play

**Files.** `src/options.ts` (new), `src/options.test.ts` (new), `src/save.ts`, `src/sound-levels.ts`, `src/impact.ts`, `src/survival.ts`, `src/high-score.ts`, `src/run-state.ts`, `src/main.ts` (changed), with their tests.

**Saved key.** `saveKeys.options = "surrender.options.v1"`: JSON `{ "music": 100, "effects": 100, "lives": 3, "continues": 10 }`. All whole numbers. `continues: 10` means unlimited, as the Tune slider's top does. The mute key `shmup.muted` is unchanged and is what **Sound** on or off sets.

**`src/options.ts`.**

```ts
export type Options = { music: number; effects: number; lives: number; continues: number };
export const optionLimits = {
  music: { min: 0, max: 200, step: 10 }, effects: { min: 0, max: 200, step: 10 },
  lives: { min: 1, max: 5, step: 1 }, continues: { min: 0, max: 10, step: 1 },
};
export const defaultOptions: Options = { music: 100, effects: 100, lives: 3, continues: 10 };
/** Reads saved text. Anything missing, not a number or out of range becomes its default; unknown keys are dropped. */
export function readOptions(text: string | null): Options;
export function saveOptions(storage: SaveStorage | undefined, options: Options): boolean;
export function stepOption(options: Options, key: keyof Options, step: -1 | 1): Options;
/** Makes the running game use them. */
export function applyOptions(options: Options): void;
```

**Data flow.**

- **Music:** `applyOptions` sets a new `soundLevels.musicMaster = music / 100`. `CombatAudio.music()` sets `musicLevel.gain.value = musicRules.gain * soundLevels.musicShare * soundLevels.musicMaster`.
- **Effects:** a new `GainNode`, `effects`, made in `unlock()` beside `mix`, feeding `mix`. `battle` and the `VoicePlayer` connect to `effects` in place of `mix`, and `playBuffer`'s default `into` becomes `effects`. `musicDip` still feeds `mix`. The super bomb goes through a second new node, `bombLevel`, into `output`. Both gains are set to `soundLevels.effectsMaster` in `music()`'s neighbour, a new `CombatAudio.levels()` called once a frame.
- **Lives, continues:** `applyOptions` sets `survivalRules.lives` and `survivalRules.continues` (10 becomes `Infinity`). `newRun()` already reads `survivalRules.lives`.
- **High score (*P3*):** `RunState` gains `extraLives: boolean`, set in `newRun()` when `survivalRules.lives > 3`. `addPoints` passes it on, and `scoreCounts` returns false for it.
- **As built:** no `extraLives` field. `newRun()` sets the existing `scoreCounted` to false when `survivalRules.lives` is over `mostLivesForHighScore` (3, in `src/high-score.ts`), and nothing ever sets it back. `winLives` does not read it, so such a run still wins extra lives.
- **As built:** `applySoundValues`, which only tune mode calls, sets `musicMaster` and `effectsMaster` back to 1. Otherwise the panel's Sound values would be scaled by Options and not win.
- **Order at start-up (*P4*):** `applyOptions(readOptions(...))` runs first; the existing `if (tuneMode) apply...` lines run after it and win.

**Tests.** `readOptions` on null, on bad JSON, on a string in place of a number, on 205 (clamped to 200), on 15 (not on a step: rounded to 20), on an unknown key. `stepOption` stops at both limits. `applyOptions` with `continues: 10` gives `Infinity`. A run started at 4 lives never sets the high score, even after losing one. `src/impact.test.ts`: with `effectsMaster` 0.5 an explosion reaches the destination at half its level and the music does not change.

**Done when.** Tests pass; traces identical (defaults change nothing). With `localStorage["surrender.options.v1"]` set by hand to 5 lives, a flight from `/` starts with five marks and one from `/?tune` starts with the Tune panel's number.

### Piece 5. The title screen and its sound gate

**The design (Edward, 2026-12-31):** option A with B's callouts and drones. Each callout blinks for 3 s in turn, and while it blinks its feature is shown in action. The art board's second-round file, `MarqueeCallouts.dc.html`, holds the layout and the timing as drawn for him: the cannon fires twin bolts, then two pairs of missiles leave the wing rails, then the four drones move ahead and fire their beams. With the reduced-motion setting nothing moves there; the game itself ignores that setting (Edward, 2026-12-16), so the title in the game always moves. He approved it ("Yes, build this") and then asked for B's menu in it: a list at the lower left, with a box round the chosen row in place of the `>` mark. The board has that now. The fighter on the title is the detailed drawing; the fighter flown in the game keeps today's (`fighterTraces`), so the title's strokes live in `src/title-art.ts`.

`titleScene(seconds)` in `src/title-art.ts` returns the same picture for a given time, so a test can ask for the frame at 0.5 s, 3.5 s and 6.5 s and check which callout is bright and that bolts, missiles or beams are present.

**Files.** `src/title-art.ts` (new), `src/title-art.test.ts` (new), `src/title-scene.ts` (changed), `src/arcade-display.ts` (changed), `src/impact.ts` (changed).

**`src/arcade-display.ts`.** Export the loop that draws lines with a glow and a core as `drawTexts(graphics, texts: DisplayText[], weights?)`. `drawDisplay` calls it. No change to what it draws.

**`src/title-art.ts`.** Pure: `titleTexts(state: { high: number; index: number; soundLocked: boolean }): DisplayText[]`, `titleLines(): Segment[]` for the rules, grid and fighter (`fighterTraces` from `src/fighter-shape.ts`), and `titleRows: { id: "start" | "options" | "test"; y: number; height: number }[]`. Its `strings`: `SURRENDER`, `START`, `OPTIONS`, `TEST`, `HI SCORE`, `MEADE STREET 2026`, `TAP OR PRESS A KEY FOR SOUND`.

**`src/impact.ts`.** `CombatAudio.locked()`: true while sound is switched on and the context is not running.

**`src/title-scene.ts`.** `create()`: set the camera zoom as `FlightScene.create()` does, attach the audio, make one `Graphics`. `update()`: read `menuHeld` and `stepMenuInput`, then `stepMenu`; redraw only when the state's key changes, as `drawArcadeDisplay` does. A pointer on a row chooses it (`rowAt`). Start runs `this.scene.start(sceneKeys.flight)`; Options and Test open their screens (pieces 6 and 7; until then the rows are drawn dim and do nothing).

**The sound gate.** While `locked()`, the sound line shows under the menu. A controller press still starts the game: Edward must not be stopped by it. The line goes when a tap or key unlocks the sound.

**Tests.** `titleTexts`: every character has a glyph; no line runs outside 8 to 352 px; the chosen row is the only one in the bright ink; the sound line is present only when locked. `titleRows` are each at least 22 px high and do not overlap.

**Done when.** Screenshots at 834 × 1112 of the title with each row chosen, locked and unlocked, match the art board's layout. Controller (simulated `navigator.getGamepads`), keyboard and tap each start a flight. Playtest: https://app.surrendergame.app/ on the iPad with the Lite 2.

**As built.**

- `src/title-art.ts` gives plain strokes with their own colours and widths, so `src/arcade-display.ts` did not change. Piece 8 or 10, whichever is first to draw words over a flight, exports `drawTexts` then.
- `titleScene(seconds)` holds what moves, `titleBackdrop()` what does not, and `titleTexts(state, seconds)` every word. The drones fire from about 0.8 s into their turn, so the test asks for 7.5 s, not 6.5 s.
- `textLines` in `src/vector-font.ts` gives whole lines of lettering. `textSegments` is made from it. Single strokes left gaps at the corners of the large letters.
- **The touch deck on the title:** its dead controls (the D-pad, the four buttons, Pause, Speed, Hide controls and the status hint) are hidden but keep their space, so the playfield does not resize when a flight starts. Sound, Tune, Full screen and Watch demo stay. A controller hides the whole deck, as in a flight.
- **Changed by Edward, 2026-12-31:** the callouts show the flight's own cannon, missiles and drones, and the ground scrolls toward the player. `src/title-weapons.ts` runs them with the flight's rules, in the flight's own pixels, and `src/title-scene.ts` shows them at twice their size, as it does the fighter. `titleScene` is gone: `titleFighter`, `titleCallouts(seconds)`, `titleGround(seconds)` and `titleBackdrop()` hold what is drawn as strokes. Fire passes behind the words.
- A tap counts only on the left half of the playfield, over a row. A tap elsewhere unlocks the sound and starts nothing.

### Piece 6. Options screen and Controls screen

**Files.** `src/options-screen.ts` (new), `src/controls-art.ts` (new), their tests, `src/title-scene.ts` (changed).

**Options.** Rows, each a `MenuRow` of kind `value` unless noted: **MUSIC** `< 100% >`, **EFFECTS** `< 100% >`, **SOUND** `ON` or `OFF`, **LIVES** `< 3 >`, **CONTINUES** `< UNLIMITED >`, **CONTROLS** (action), **BACK** (action). A `change` event calls `stepOption`, `saveOptions`, `applyOptions` and `combatAudio.levels()` at once (only a flight calls `levels` for itself), so the level is heard while it is set. Changing **EFFECTS** plays the `pickup` cue; **MUSIC** is heard only once piece 11 or a flight has music playing, so say so in the PR. If saving fails, one line reads `NOT SAVED ON THIS DEVICE`.

**Controls.** `controlsArt(id: string | undefined, kind: "pad" | "keys" | "touch")` returns lines and texts. For a controller: an outline of a Super Nintendo-style pad with each button labelled by its action. The letter on each face button comes from `padLayout(id)`: on the `letters` and `sn30Mac` layouts the bottom button is B, right A, left Y, top X. Labels: `CANNON`, `BOMB`, `MISSILES`, `FORMATION`, `SELECT - SPEED`, `START - PAUSE`. With no controller: the key list from `actionMap`, or for touch a line each for drag, hold and the deck's buttons. The screen follows the controller as it connects or disconnects.

**Tests.** Each value row shows its limit by dropping the `<` or `>`. Every label has glyphs and fits 8 to 352 px. `controlsArt` puts `CANNON` on the bottom button for all three layouts. A changed option is in storage after one event.

**Done when.** Screenshots of both screens; changing Lives to 5, going back and pressing Start gives five marks. Playtest link to the title.

**As built.**

- `src/menu-screen.ts` draws and taps any menu past the title: `menuPicture`, `menuTap`, `screenRows`. Piece 7 uses it. `src/title-scene.ts` holds which screen is up, and `parents` where each goes back to.
- **A tap on a value row:** the left half of the value steps it down, the right half up, and the label only takes the focus. A tap on an action row chooses it.
- The fighter, its weapons and the callouts are put away on these screens; the ground goes on moving.
- `CombatAudio.setSound` and `soundOn` switch the sound for the row and the page's button alike.
- While LIVES is over 3, a line says that the flight sets no high score (Edward, 2026-12-31). A failed save takes its place.
- The `position` layout, which is any controller not measured, shows no letters on its buttons, since they are not known.

### Piece 7. Test menu

**Files.** `src/test-menu.ts` (new), its test, `src/title-scene.ts` (changed).

**Rows (*P5*).** **PRACTICE**, **WATCH DEMO**, **CONTROLLER TEST**, **TUNE**, **ROUTE TIMELINE**, **BACK**. Practice opens a second list: **DISTRICT** `< NEON PORT >` (from `districtStarts`, then `SUPER WARDEN`), **WEAPONS** `< START >` or `< FULL >`, **FLY**, **BACK**.

`practiceHref(district, full)` returns `?encounter=<id>` with `&loadout=max` when full. **FLY** runs `location.assign(practiceHref(...))`. **TUNE** assigns `tuneOpenUrl(location.href)`. The two tools assign `controller.html` and `timeline.html`. **WATCH DEMO** runs `this.scene.start(sceneKeys.flight, { demo: true })`.

**Tests.** `practiceHref` for the first district, the Super Warden (`encounter=boss`) and full weapons. The district list has six entries in route order.

**Done when.** From the title with a simulated controller: Test, Practice, Switchyard, Full, Fly lands on `/?encounter=yard&loadout=max` in the Switchyard.

**As built.**

- The bomb button ends a demo opened from this menu, by reloading the title's address, as the demo's own end does. A controller hides the touch deck, and with it the demo's only way out. Piece 9 or 11 can replace the reload. A demo opened by its link is unchanged.
- Every `scene.start` of the flight says `{ demo: true }` or `{ demo: false }`. Phaser hands a scene its last data again when given none, so piece 9 must pass data too: `{}` is enough for a new run, but nothing at all would bring back a continue's `run` and `from`.

### Piece 8. Stage card

**Files.** `src/stage-card.ts` (new), its test, `src/main.ts` (changed).

`stageCard(flight: { demo: boolean; fromLink: boolean; continued?: string }): { top: string; name: string } | undefined` (*P7*). `FlightScene.update()` draws it with `drawTexts` on its own `Graphics` at depth 11, over the arrival, while `this.arrival` is set, fading over the last 0.4 s. It is drawn in `update()`, so no trace can change.

**Tests.** Title-started: `STAGE 1`, `GLASS MERIDIAN`. Continued in the Switchyard: `SWITCHYARD`. Demo and link flights: undefined.

**Done when.** Traces identical. Screenshot at 1 s into a title-started flight shows the card clear of the fighter's close-up.

**As built.** `src/line-art.ts` holds `drawStrokes`, moved from `src/title-scene.ts`; it draws words over a flight too, so `drawTexts` in `src/arcade-display.ts` was not needed. A continued run's card reads STAGE 1 over the district's name.

### Piece 9. Tally, and leaving a flight without a reload

**Needs first.** Edward's answer on the long debrief.

**Files.** `src/tally.ts` (new), its test, `src/handlers/boss-handler.ts`, `src/main.ts`, `src/fly-again.ts`, `index.html` (changed).

**`src/tally.ts`.** Pure: `tallyLines(run, end: RunEnd, lifeBonus): { label: string; value: string }[]`: `SCORE`, `LIFE BONUS` (cleared only), `DESTROYED`, `ACCURACY`, `CONTINUES` (when used), and `NEW HI SCORE` when it is one. `tallyChoices(end, mayContinue, fromLink)` (*P9*): `CONTINUE`, `PLAY AGAIN`, `TITLE`; or for a link flight `CONTINUE`, `FLY AGAIN`.

**`src/main.ts`.** `stepEnding` shows the tally in the playfield in place of `showDebrief`: lines appear one each 0.25 s, then the choices become a menu (`stepMenu`). `followDebrief` goes; its rule that a held button chooses nothing lives on in `MenuInputState`.

- `CONTINUE`: `continueFlight()`, unchanged.
- `PLAY AGAIN`: `this.scene.restart({})`, a new run from the route's start.
- `TITLE`: `this.scene.start(sceneKeys.title)`.
- `FLY AGAIN`: `location.assign(flyAgainHref(location.search))`, as now.
- An attract or demo flight goes to the title where it reloaded the page; `?mode=demo` by link still reloads.

**The long debrief (Edward, 2026-12-31):** the playfield shows the short tally, and a **DETAILS** choice opens today's `#result` panel with its full report. Back closes it and returns to the choices.

**Risk, check first.** `scene.restart({})` after a cleared run: everything `create()` does not reset. `crossing-crown-boss` is the trace to read first.

**Tests.** `tallyLines` for a cleared run with two lives (10,000 bonus), a lost run with one continue, and a new high score. `tallyChoices` for each of the five cases.

**Done when.** With a simulated controller, from `/`: start, lose (lives set to 1 in Options), tally, Title, start, and the navigation count is still 1. From `/?encounter=crown`: lose, Fly again reloads the same address. Smoke gains: title, start, quit path. Playtest: M3's exit check, first attempt.

**As built.**

- `src/menu-reader.ts` (`MenuReader`) reads the controller, the keys and taps for the title, its screens and the tally. Piece 10's pause menu uses it too.
- The heading of a cleared flight is STAGE CLEAR, which fits; the top bar still reads MERIDIAN CLEAR.
- **What `create()` did not reset** and now does: the missile rail's side, the lock hue, the two cue flags, the demo's pickup guide and the deck's shown or hidden state. Held keys are let go as a flight closes, since the next screen cannot hear them released. The demo puts its caption and its deck link back.
- Every way out passes data: `restart({ demo: false })`, `start(title, { high })`. The title fades out whatever music the flight left playing.
- A demo opened from the title goes back to it with no page load; the demo's own link still reloads.
- The `flyAgain` action is gone: the menus' own buttons choose now.
- Smoke's quit path comes with piece 10, which adds quitting.

### Piece 10. Pause

**Edward, 2026-12-31:** no statistics and no panel. The word **PAUSED** is drawn in the playfield and fades out after 3 s, so the frozen game can be seen and a screenshot taken. While paused, the speed and the drone formation can still be changed.

**Files.** `src/pause.ts` (new), its test, `src/main.ts`, `src/player-input.ts`, `index.html` (changed).

- `pausedNotice(secondsPaused)` returns the word's opacity: 1 until 2.5 s, falling to 0 at 3 s (*proposal*: the fade takes the last half second). `FlightScene` counts `secondsPaused` from real time, `delta`, since the game clock is stopped, and draws the word centred with `drawTexts`.
- `showStats()` and the `#stats` element go. The build line it carried stays on the touch deck; with a controller the deck is hidden, so the line is also drawn small at the foot of the playfield while the word shows (*proposal*).
- **Speed and formation while paused.** Today `update()` and `PlayerInput` skip both when `this.paused` (`src/main.ts` 834-838; `src/player-input.ts` 167-168; the deck taps in `bindPointer`). Remove that condition for `formation` and `gear` only. The bomb stays blocked. The display redraws at once, so the new speed chevrons and the formation strip show on the frozen frame; Whether the drones also move on the frozen frame is not known: *inferred*, not read, that they move only when the flight steps. Read `cycleFormation` and `src/drones/` first, and tell Edward which it is in the playtest question.
- `shouldAutoPause(event: "hidden" | "padLost", state)` as first planned: a live flight pauses itself when the page is hidden or the controller disconnects (*proposal*).

**Hold Start for 2 seconds and a menu opens** (Edward, 2026-12-31). `holdOpensMenu(secondsHeld)` in `src/pause.ts` is true from 2 s. A press of Start pauses at once, as now; if it is still held 2 s later, the menu opens over the paused flight: **RESUME**, **OPTIONS**, **QUIT TO TITLE** (*P8*; Quit asks No or Yes, No first; a link flight has no Quit row). Releasing before 2 s leaves the plain pause. The same hold works on P or Escape and on the deck's Pause button (*proposal*). While the word PAUSED shows, a line under it reads `HOLD START FOR MENU` (*proposal*), and both fade together. Options opens piece 6's screen and returns to the menu; back (A) or Resume returns to the flight.

**Sound.** The music plays on quieter while paused, `musicRules.paused` (Edward, 2027-01-01: "Play on, quieter").

**Tests.** `holdOpensMenu` at 1.9 and 2 s; a release at 1 s and a new press does not add up to 2. `pausedNotice` at 0, 2.5, 2.75 and 3 s. A formation press while paused changes `wing` formation's index and a bomb press does nothing. `shouldAutoPause` in each state.

**Done when.** Traces identical. Screenshots at 1 s and 4 s of a pause show the word, then the bare frozen frame. Playtest link, on the iPad with the Lite 2.

**As built.**

- On a paused flight the button resumes as it is **let go**, not as it goes down, because it may be held for the menu. `PauseButton` in `src/pause.ts` holds that rule for the controller, the keys and the deck alike.
- `src/pause-menu.ts` (`PauseMenu`) is the menu; `src/options-menu.ts` (`optionsMenu`) is the Options and Controls screens, shared with the title.
- **Tune mode's pause menu has no OPTIONS** (*P4*: the panel's values win).
- Read and seen: the drones move only as the flight steps, so a formation chosen while paused shows on the strip, and the drones take it up on resuming.
- The build line under PAUSED is the version, commit and date; the lettering has no colon or middle dot for the rest.

### Piece 11. Attract mode

**Files.** `src/attract.ts` (new), its test, `src/title-scene.ts`, `src/main.ts` (changed).

`stepAttract(state: { phase: "title" | "demo" | "score"; seconds: number }, seconds: number, anyInput: boolean)` returns the next state (*P6*). The title counts only while no menu but the top one is open. `demo` starts the flight with `{ demo: true, attract: true }`; in an attract demo `FlightScene` ends after 45 s or at the demo's own end, and any button, key or tap returns to the title. `score` is a title-scene screen: `HI SCORE` and the number, large.

**Tests.** 19.9 s of no input stays on the title, 20 s moves on; any input in any phase returns to the title with the clock at 0; demo to score to title in order.

**Done when.** Left alone in headless Chromium for 80 s of game time, the page shows title, demo, score, title, with no page load and no error. A simulated press during the demo returns to the title.

**As built.** The title scene counts the title and the high score, and the flight counts its own 45 s; each hands the next part over as it starts the other scene (`attract` in their data). `AnyInput` in `src/attract.ts` hears every press, a button held included. The demo keeps its lessons.

### Piece 13. The demo plays the game

**Tier: Standard.** Independent review before merging.

**Changed by Edward, 2027-01-02,** after watching it: the pilot flies in strokes and does not rest, so the aim and station terms below are gone (`pilotRules.stroke`); and the round is title, demo, high scores, title, lessons, title.

**Built, 2027-01-01.** Two of the numbers below were set from the first measurement, as the piece allows: steadiness is 1.5, not 0.5, because the ship trembled; a bomb is for three shots within 130 px, not four within 90, because that never happened. Danger is added up over the 0.6 s, not taken at its nearest, so that the ship leaves something it is already beside. The distances in the other terms are judged 0.15 s ahead and weighed for every 40 px.

**Today** (read at `3bfd94a`). In `src/main.ts`, `demo` means two things: the flight does not count, and the flight teaches. The teaching is why it does not look like play. The ship follows a sine wave (1546), the lessons hold the triggers (1368, 1410, 1417), ground enemies and reinforcements are off (1216, 1354), every pass shows `fullRoster` (1941), and hulls and shots cost nothing (1498, 2570).

**Correct means.** Attract mode shows the flight a player gets, flown by a pilot that aims, dodges and collects chips, with missiles, formations and bombs in use. Nothing it does is saved or counted. Watch demo and `?mode=demo` are unchanged, lessons included. In attract mode the lessons follow the pilot's demo, as a shorter second part (Edward, 2027-01-01).

**Files.** `src/attract-pilot.ts` and its test (new); `src/attract.ts`, `src/attract.test.ts`, `src/meridian.ts`, `src/main.ts`, `src/title-scene.ts`, `src/title-art.ts`, `tools/smoke/smoke.mjs` (changed).

**Step 1. Separate teaching from not counting.** In `FlightScene`, add `private get lessonsOn() { return this.demo && this.attract?.phase !== "demo"; }`. It is true for Watch demo, for `?mode=demo` and for attract mode's lessons, and false only while the pilot flies.

| Use | Where in `src/main.ts` |
|---|---|
| `lessonsOn`, where the flight teaches | the pickup guide in `create()` (852), `updateDemo` (1132), `mayReinforce` (1216), `groundHandler.step` (1354), the cannon and missile triggers (1368, 1410), `lockFires` (1417), `touchHulls` (1498), `steerShip` (1546), `bombs` and `lives` in `drawArcadeDisplay` (1718, 1721), `roster()` (1941), `demo` in `strikeFighter`'s `takeHit` (2570) |
| `demo`, where the flight must not count | `applyPlaytest` (826), `stageCard` (847), `gearsOn` (1528), `addScore` (1565), `endRun` (1589), `stepEnding` (1616), `demo` in the display (1723), `shouldAutoPause` (2242) |

`askForBomb` needs no change: it already returns first in attract mode.

*Done when* `npm run trace -- compare` is identical for every recording, `input-demo` included, and the attract demo shows ground enemies, its lives and its bombs.

**Step 2. The pilot, `src/attract-pilot.ts`.** Pure: no Phaser, page, clock or `Math.random`, so the same view and state always give the same order.

```ts
export type PilotView = {
  ship: Point;
  limits: { left: number; right: number; top: number; bottom: number };
  /** `solid` when touching its hull costs a hit. */
  enemies: readonly (Point & { halfWidth: number; solid: boolean })[];
  shots: readonly (Point & { vx: number; vy: number })[];
  chips: readonly Point[];
  bombs: number;
  /** The safe time after a hit or a lost ship. */
  safe: boolean;
};
export type PilotState = { heading: Direction; sinceFormation: number; sinceBomb: number };
export type PilotOrder = { steer: Direction; cannon: boolean; formation: boolean; bomb: boolean };
export const newPilot = (): PilotState;
export function flyPilot(state: PilotState, view: PilotView, seconds: number): PilotOrder;
```

Each step it scores nine headings, the eight of `eightWay` in `src/steering.ts` and staying still, and steers by the best. A heading that would leave `limits` is never chosen.

| Term | Rule | Weight at first |
|---|---|---|
| Danger | For each shot and each solid enemy, how close it comes to where the ship would be over the next 0.6 s. Under 26 px counts, more the nearer it is. Nothing counts while `safe`. | 10 |
| Aim | Across to the lowest enemy above the ship, by its `x` | 2 |
| Chip | Distance to the nearest chip in the lower two thirds of the playfield | 3 |
| Station | Distance from `y` 380, and from 40 px inside the side limits | 1 |
| Steadiness | A heading other than the last one, so the ship does not tremble | 0.5 |

- **Cannon:** held while any enemy is in view, as a player holds it.
- **Missiles:** no order. They fire by themselves on a lock (*read:* `fireOnLock: true`, `src/missile-flight.ts` 56), so aiming is what fires them.
- **Formation:** pressed every 9 s.
- **Bomb:** when one is held and four or more shots are within 90 px, at most once in 15 s.

Every weight, distance and time sits in one exported `pilotRules` object.

**Step 3. Fly it.** `FlightScene` gains `private pilot?: PilotState`, set in `create()` to `newPilot()` while attract mode's phase is `demo` and to `undefined` otherwise, so a later flight on the same page starts clean. In `advance()`, after the arrival and not while `shipAway`:

1. Build the `PilotView`. `enemies`: `this.actors` and `this.stalkerHandler.stalkers`, where visible, `inPlayfield` and not `isHidden`; `solid` is whether `this.ownerOf(actor).contactArea?.(actor)` gives an area. `shots`: `this.enemyShots`. `chips`: `this.fallingChips()`. `limits`: `shipLimits`. `bombs`: `this.run.bombs`. `safe`: `isSafe(this.run.fighter)`.
2. `const order = flyPilot(this.pilot, view, seconds)`.
3. While a pilot flies, its order is the only input: `cannonHeld` is `order.cannon`, `missileHeld` is false, and `steerShip` moves by `order.steer` at `flightSpeed`.
4. `order.formation` calls `cycleFormation()`. `order.bomb` sets `this.bombDue = true`.

The player cannot steer the demo. *Inferred* from `update()` (894-899): any press ends the demo before `advance` runs. Step 3 makes that certain.

**Step 4. Where it starts** (*P10*).

- `src/meridian.ts`: export `DistrictId`. Today `src/encounters.ts` and `src/ground-script.ts` each define it for themselves; leave those as they are.
- `src/attract.ts`: `demoStops: readonly DistrictId[] = ["port", "yard", "reactor", "crown"]`, `demoStop(showing: number): DistrictId`, which wraps round, and `demoLoadout = { cannon: 3, missiles: 3, drones: 2 }`.
- `src/title-scene.ts`: a module variable counts the showings, so it lasts while the page does. The flight starts with `{ demo: true, attract: "demo", stop: demoStop(showing++) }`.
- `src/main.ts`: `init` keeps `data.stop`, and gives an attract run three lives whatever Options says (`this.run.lives = 3` after `newRun()`). In `create()`, `startTime` is the `districtStarts` time for `stop`, ahead of `continueFrom` and `encounterStart`. On arrival (1117), a third branch: in attract mode, `this.setLoadout(demoLoadout)`.

**Step 5. Say it is a demo.** `PRESS START` joins `strings` in `src/title-art.ts`. `demoTexts(seconds)` draws it at the middle of the playfield, 14 high, on for 0.8 s and off for 0.4 s. It shows over the pilot's demo and over the lessons. DEMO stays in the top bar. While sound is locked the demo is silent, as now; otherwise it sounds like any flight.

**Step 6. The lessons follow** (Edward, 2027-01-01; *P16*).

- `src/attract.ts`: `AttractPhase` gains `lessons`. `phaseSeconds` is `{ title: 20, demo: 45, lessons: 30, score: 8 }`, and `following` runs title, demo, lessons, score, title.
- `src/main.ts`: `init`'s `attract` becomes `"demo" | "lessons"`, and `this.attract = data.attract ? attractStart(data.attract) : undefined`. In `update()` (894-899), when the phase moves from `demo` to `lessons`, `this.scene.restart({ demo: true, attract: "lessons" })`; when it moves to `score`, `leaveToTitle("score")`, as now. `leaveDemo` (1690) goes on by phase in the same way, so a pilot that loses its last ship early is followed by the lessons.
- The lessons part starts at the route's start with no `stop`, exactly as Watch demo does. Any press ends it, as it ends the pilot's demo.

**Tests** (each fails first).

- `stepAttract`: title, demo, lessons, score, title in order; 29.9 s of lessons stays, 30 s moves on; a press in the lessons returns to the title.
- `flyPilot`: a shot falling on the ship makes it leave that column. Between two shots with a gap, it ends nearer the gap than either shot. With no shots and one enemy to the left, it steers left. With a chip near and no danger, it steers to the chip; with danger on the chip's side, it does not. At the left limit it never steers left. While `safe` it ignores a shot. No bomb with `bombs: 0`, and none twice in 15 s. The same view and state give the same order.
- `demoStop`: four in turn, then the first again.
- Smoke: after attract mode's demo, what is saved under `saveKeys` is as it was.

**Measure, and put in the PR.** A script in headless Chromium flies each of the four stops for 45 s and prints enemies destroyed, hits, ships lost, chips, missile volleys and bombs. *Done when*, at every stop: at least 15 destroyed, at least one missile volley, no more than two ships lost, and the ship inside its limits throughout. These numbers are the agent's first guesses; set them from the first run and say so in the PR. To reach them, change `pilotRules`, never the flight's rules.

**Done when.** The steps above; traces and density identical to `main`; left alone for 115 s, the page goes title, demo, lessons, scores, title with no error and no page load; screenshots at 5, 20 and 40 s of each stop look like play. **Edward's playtest:** leave the title alone for five minutes on the iPad. Does it look like someone playing?

**Risks.**

| Risk | First check |
|---|---|
| The pilot looks like a machine. | Steadiness and the aim's weight. |
| A Reaper's blade and a Warden's beam are not in the view, so the pilot flies into them. | Ships lost at each stop in the measurement. If they are the cause, add them to the view as solid. |
| Scoring nine headings against every shot costs frame time. | The frame meter at Crown Gate. Over 1 ms a step, choose a heading every fourth step. |

### Piece 14. The top 10 high scores

**Tier: Standard.** It changes saved values, so independent review before merging.

**Correct means.** Ten scores, highest first, kept on the device. A flight enters only if it began from the title and still counts by today's rules: three lives or fewer at the start, not continued, not a demo, not invulnerable. The score saved before this piece is not lost.

**Files.** `src/score-list.ts` and its test (new); `src/high-score.ts`, `src/high-score.test.ts`, `src/save.ts`, `src/main.ts`, `src/title-scene.ts`, `src/title-art.ts`, `src/title-art.test.ts`, `src/tally.ts`, `src/tally.test.ts`, `tools/smoke/smoke.mjs`, `README.md` (changed).

**Saved key.** `saveKeys.scores = "surrender.scores.v1"`: JSON of `ScoreEntry[]`, ten at most, highest first. `surrender.highScore.v1` is read to bring the old score in. It is never written again and never removed, so an older build still finds it.

**`src/high-score.ts`.** Pure but for storage:

```ts
export type ScoreEntry = { initials: string; score: number };
export const listLength = 10;
export const defaultInitials = "AAA";
export const presetScores: readonly ScoreEntry[];   // P11
export function readScores(storage: ScoreStorage | undefined): ScoreEntry[];
export const saveScores = (storage: ScoreStorage | undefined, scores: readonly ScoreEntry[]): boolean;
/** Where `score` would stand, counted from 0, or undefined when it does not make the list. */
export function rankOf(scores: readonly ScoreEntry[], score: number): number | undefined;
/** A new list with `entry` in its place. */
export function enterScore(scores: readonly ScoreEntry[], entry: ScoreEntry): ScoreEntry[];
```

- **Presets:** `SUR` 100000, `REN` 90000, `DER` 80000, `GLA` 70000, `SSM` 60000, `ERI` 50000, `DIA` 40000, `PRT` 30000, `YRD` 20000, `CRN` 10000.
- **`readScores`:**
  - Nothing saved: the presets, with the old high score entered as `YOU` if it ranks (*P12*). Save that.
  - Text that is not JSON, or not an array: the same.
  - A good array: drop any entry whose score is not a safe whole number above 0, or whose initials are not exactly three allowed characters. Sort the rest and cut to ten. A list left short is not filled up with presets.
- **`rankOf`:** a score of 0 never ranks, and a tie goes below (*P14*).
- `readHighScore`, `saveHighScore` and `nextHighScore` go, with their callers and tests. `scoreCounts`, `stillCounts` and `mostLivesForHighScore` stay.

**`src/main.ts`.**

- `private scores: ScoreEntry[]`, read in `create()`. The `highScore` field (371) and `newHigh` (497) go.
- `private get countsForList() { return opened === "title" && this.run.scoreCounted; }`. A Tune flight is a link's flight, so it never counts (*read:* `flightParams` in `src/start-mode.ts`).
- `highScore` becomes a getter: the greater of `this.scores[0]?.score ?? 0` and, when `countsForList`, `this.run.score`.
- `addScore` (1572-1576) saves nothing.
- `stepEnding`, on a flight that is not a demo: when `countsForList` and `rankOf(this.scores, this.score)` gives a rank, enter `{ initials: defaultInitials, score }`, save, and keep the rank for the tally. Closing the page from here on loses nothing. Piece 15 then lets the initials be changed.
- `leaveToTitle` (1686) hands over `scores` in place of `high`, and `TitleScene.init` takes it. If saving failed, the list goes on in memory while the page is open, as `high` does today.

**The tally.** `TallyResult.newHigh: boolean` becomes `rank?: number`, counted from 0. `tallyLines` shows `NEW HI SCORE` for rank 0, and `RANK` with `rank + 1` for the others.

**The list's picture, `src/score-list.ts`.** `scoreListPicture(scores: readonly ScoreEntry[], highlight?: number): ScreenPicture`.

- Heading: `HI SCORES`, by `headingText`.
- Ten rows from `y` 112, 28 px apart, lettering 12 high. Each has its place, right-aligned at `x` 92; its initials, from 120; and its score in six digits, right-aligned at 300. The three are drawn apart, never joined into one string.
- First place is white and the rest cyan. The highlighted row is gold with a glow.

It replaces `highScoreTexts` on the title's `score` screen, which attract mode shows for 8 s, as now. Any press still returns to the title.

**Tests** (each fails first).

- `rankOf`: above the first, between two, equal to one, below the tenth, 0, and in a list of three.
- `enterScore`: keeps ten, and does not change the array it was given.
- `readScores`: nothing saved; an old score of 162,100 (first, as `YOU`); an old score of 5,000 (not in the list); bad JSON; an object; an entry with a negative, fractional or text score; four-letter initials; twelve entries; storage blocked.
- `tallyLines`: rank 0, rank 6 and no rank.
- `scoreListPicture`: every character has a glyph (`hasGlyph`), every row is inside the playfield, and one row is gold when highlighted.

**Done when.** Smoke, from `/` with 1 life in Options: lose with a score that ranks, reload, and the list still holds it. The same from `?encounter=yard` leaves the list as it was. Traces identical. Screenshots of the list with the presets, and with a new entry highlighted. **Edward's playtest:** is his own score on the list the first time he looks?

**Risk, check first.** The flight's top bar reads `highScore` every frame. On a playtest link it must show the list's first score and never rise with the flight.

**As built.**

- `FlightScene` reads the list once, as it is made, and not in `create()`. A list that cannot be saved then lasts from flight to flight while the page is open, as the one high score did.
- `initialsSet` is in `src/high-score.ts`, which needs it to check saved entries. Piece 15's `src/initials.ts` imports it from there.
- `scoreListPicture`'s `highlight` is tested, and first used by piece 15.
- Smoke checks the part a real browser can settle quickly: the earlier high score heads the saved list, and a quit flight leaves it alone. The flights that must be lost to rank were stepped by hand, with the other checks in the PR.

### Piece 15. Three initials for a high score

**Tier: Standard.** Needs piece 14. Independent review before merging.

**Correct means.** A flight that makes the list asks for three characters, by controller, keys or touch, and the list then shows them beside the score. The initials entered last are offered first.

**Files.** `src/initials.ts` and its test (new); `src/save.ts`, `src/menu-reader.ts`, `src/main.ts`, `tools/smoke/smoke.mjs`, `README.md` (changed).

**Saved key.** `saveKeys.initials = "surrender.initials.v1"`: three allowed characters. Anything else reads as `defaultInitials`.

**`src/initials.ts`.** Pure:

```ts
export const initialsSet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.- ";
export type InitialsEntry = { letters: [string, string, string]; slot: 0 | 1 | 2; done: boolean };
export const startEntry = (last: string | null): InitialsEntry;
export function stepEntry(entry: InitialsEntry, press: MenuPress): InitialsEntry;
export function typeLetter(entry: InitialsEntry, key: string): InitialsEntry;
export function entryTap(tap: Tap): { slot: 0 | 1 | 2; step: -1 | 1 } | "ok" | undefined;
export function entryPicture(entry: InitialsEntry, score: number, rank: number, seconds: number): ScreenPicture;
```

| Hand | Change the letter | Next letter | Back | Finish |
|---|---|---|---|---|
| Controller | D-pad up and down; holding repeats (`menuRepeat`) | B, Start or right | A or left | B or Start on the third |
| Keys | Type it, or the up and down arrows | Typing moves on; Enter or the right arrow | Backspace or the left arrow | Enter on the third |
| Touch | Tap above or below it | Tap another letter | The same | Tap OK |

- **Stepping:** up goes forward through `initialsSet`, A to B, and it wraps round both ways.
- **Back on the first letter does nothing.** The score is already in the list, so there is nothing to cancel.
- **Typing:** a typed letter fills the current slot and moves on, except from the third, where Enter finishes. Space types a blank. A character outside the set changes nothing.
- **Touch areas:** 60 px wide and 44 px high, above and below each letter: about 120 by 88 CSS px on the iPad.
- **Picture:** `RANK` and the place, the score, three letters 40 high at `x` 120, 180 and 240, and `OK`. The current letter is white over a blinking line, with a chevron above and below it, drawn as strokes, since the lettering has no up or down mark. A blank shows as its line alone.

**`src/menu-reader.ts`.** Letter keys must type here, not steer: in every other menu Z chooses and W, A, S and D move. `MenuReader` gains `typing = false`. While it is true:

- `keydown` also keeps `event.key` when it is one character long, under the checks that are there now (no Ctrl, Cmd or Alt, no repeat, not a key that belongs to the page).
- `read()` returns those as `typed: string[]`, and passes `menuHeld` only the arrow keys, Enter, Backspace and Escape.

**`src/main.ts`.** `FlightScene` gains `entry?: InitialsEntry`. When a flight ends, in order:

1. `stepEnding`, which enters the score (piece 14).
2. The tally's lines.
3. For a flight that ranked: the entry, with `this.reader.typing = true`.
4. The list, with its row highlighted, until a press or 6 s.
5. The tally's choices.

`this.reader.open()` is called at each change, so a button held from the fight, or from the screen before, does nothing. On `done`: put the letters in the row at the kept rank, `saveScores`, save them under `saveKeys.initials`, and set `typing` back to false. A lost run can still CONTINUE afterwards. Pausing stays off, as it is over the tally today. If the controller disconnects, the entry waits, and touch or keys can finish it.

**Tests** (each fails first).

- `stepEntry`: up from A gives B; down from A gives a blank; a hold repeats; confirm three times finishes; back on the first slot changes nothing; right on the third changes nothing.
- `typeLetter`: `e` gives `E` and moves on; `é`, `Shift` and `Enter` change nothing; a letter typed on the third slot does not finish.
- `entryTap`: each area, between them, and OK.
- `startEntry`: `"EDF"`, `"ed"`, `""` and `null`.
- `entryPicture`: every allowed character has a glyph.
- `MenuReader` with `typing` on: W is typed and moves nothing; with it off, W moves up and nothing is typed.

**Done when.** With a simulated Lite 2, from `/`: lose with a score that ranks while holding B from the fight, which enters nothing; set three letters; finish; and see the row highlighted. Then PLAY AGAIN and lose again: the same letters are offered. The same by keys and by taps. Closing the page during the entry leaves the score in the list. Smoke covers the controller's way. Traces identical. **Edward's playtest**, with the Lite 2 and then by touch: enter his initials, and check that they are still there after reloading the page.

**As built.**

- `InitialsScreens`, in `src/initials.ts`, holds the two screens in order, as `PauseMenu` does its own, so that their order is tested without a browser.
- The score goes in the list under the initials that will be offered, not always under `AAA`, so a page closed during the entry keeps the likeliest name.
- `entryTap` also gives a `step` of 0: a tap on a letter picks it without changing it.
- The heading is `YOUR INITIALS`, with the rank and the score as lines under it.
- While the initials are up, the flight's own keys are off: H would otherwise hide the touch controls as it is typed.
- The initials given last are also kept in memory, for a browser that saves nothing.

### Piece 12. Exit check and records

**Comes last**, after pieces 13 to 15.


- **Edward's check**, on the iPad with only the Lite 2, from https://app.surrendergame.app/ : title, play, lose or clear, tally, initials if the score ranks, title, play again. Leave the title alone for the demo and the top 10. Then one playtest link, to see it still opens its encounter.
- `README.md`: the title, Options, the Test menu, and that links skip the title. `agents/project.md`: any rule his answers changed. `CHANGELOG.md` and the version only when he authorises a release.
- Close M3 in the log with his words.

---

## Risks, and what to check first

| Risk | First check |
|---|---|
| A second flight in one page load inherits state from the first. | Piece 3's list of module-level state; fly twice from the title and compare the first 600 frames with a fresh load. |
| The tools lose the flight at `scenes[0]`. | `npm run trace -- compare` and `npm run density` in piece 3, before anything else is built on it. |
| Safari does not count a controller press as a gesture, so a controller-only player hears nothing. | The sound line in piece 5, on Edward's iPad. If it is missed, make it larger before changing the rule. |
| Menu text too small on the iPad. | Piece 5's playtest. Row height is a constant in each layout module. |
| Options and Tune disagree and confuse a playtest. | *P4*; the Tune panel's intro gains a line saying its values win. |
| The canvas menus are invisible to a screen reader. | Edward ruled screen-reader support out for the game on 2026-12-19. The touch deck and any remaining page panels keep WCAG 2.2 AA. |
| `Infinity` in JSON. | `continues` is saved as 10, never as `Infinity`; piece 4's test. |

## Still to ask Edward

1. The go-ahead for pieces 13 to 15.
2. P1 to P16, where he would change one.
3. With piece 10: the music while paused.
4. Before a release: the version number. M2 and M3 together would be 0.2.0 by the project's rule.
5. Defects 6 and 9 of the review, which M3's row lists "if Edward agrees": the patrol Warden's exit, and the boss meter inside the HUD band. Check each against today's code first; several were fixed in M2.
