# Surrender: project instructions

This file holds what is specific to Surrender: its users, test hardware, commands, policies and working rules. [AGENTS.md](../AGENTS.md) holds Edward's general practices for every project. **Where the two differ, this file wins.**

- **Enemy density has a floor.** "25% less density overall than we had yesterday. No less than that." *(Edward, 2026-12-29)* `npm run density` measures it and fails below it. Run it after any change to the pass script, the ground script, reinforcements, enemy hit points or the fighter's weapons.
- **The enemy mix is tracked.** "I killed 1000 scouts and less than 10 of other enemy types. We need much more diversity", and "Tracks the numbers of enemy types to ensure diversity". *(Edward, 2026-12-29)* `npm run density` counts the kills by type and fails when scouts are more than 60% of flying kills or another type falls under its minimum.
- **Two heavy enemy types at a time:** Wardens, Reapers, stalkers, frigates and raiders. *(Edward, 2026-12-29)* It replaces "one heavy at a time" of 2026-12-28. `src/pacing.ts` holds a third type back.
- **Agents update this file** when Edward decides something that changes a rule or a fact here. Date the change and name him, as the notes below do, in the same PR as the work it belongs to.
- **Decisions, playtest answers and flight results go in [log.md](log.md)**, in his own words where they are short, not in an agent's private memory. An agent's memory holds only where to look. *(Edward, 2026-12-27)*

AGENTS.md is the shared template's file, unchanged, from [meadestreet/project-template](https://github.com/meadestreet/project-template) at `a3a01a0` *(Edward, 2026-12-31: "we should update from the template")*. Change it there first, then copy it here. References below to numbered sections and to "the practices below" mean AGENTS.md.

## Overrides

Where Surrender deliberately differs from the template:

| The template says | Surrender | Decided |
|---|---|---|
| Merge only on Edward's explicit OK (section 12). | Merge when CI is green, after an independent review for significant changes. Confirm the deployed commit after each merge. Tags and releases still need his OK. | Edward, 2026-12-27 |
| Motion respects the reduced-motion setting (sections 6 and 8). | The game ignores it: it is constant movement by nature. | Edward, 2026-12-16 |

## Where the text below is out of date

Found on 2026-12-27 by checking that text against the log and the repository. The text itself is unchanged until Edward says to correct it.

Edward has decided these, so follow them now:

| The text below says | Now |
|---|---|
| Merge only on his explicit OK (Branch and merge policy), and obtain authorization to merge (Verify and release). AGENTS.md section 12 says the same. | Merge when CI is green, after an independent review for significant changes. Confirm the deployed commit after each merge. *(Edward, 2026-12-27)* Tags and releases still need his OK. |
| The SN30 Pro is not a test controller, and the iPad with the Lite 2 is the only hardware test. | He also plays with an SN30 Pro, in Chrome on his Mac *(Edward, 2026-12-27)* and on the iPad *(2026-12-28)*. Say which device and controller a playtest was on. |

These come from the repository, and wait for his word on the wording:

| The text below says | The repository shows |
|---|---|
| Commands: no smoke test or traces. | `npm run smoke` flies the built game in headless Chromium, and CI runs it after the build. `npm run trace` records and compares flights (README.md, Project notes). |
| `npm run format:check` checks the format. | It covers `src`, parts of `tools`, `scripts` and the config files, not `agents/` or `README.md` (package.json). |
| The build runs on Raiden and the iPad connects through Termius. | That still works (README.md), but playtest links go to the public build at app.surrendergame.app, as Verify and release asks. |
| `src/main.ts` owns the encounter and controller input. | `src/actions.ts` maps buttons and keys to actions, and `src/handlers/` holds the enemies. `src/main.ts` still runs the flight. |
| Read the latest log entry. | The log asks for its top paragraph and its last three entries. |

---

## Project specifics (fill in per project)

- **Purpose and users:** Surrender, an original vertical arcade shooter. Edward is the only player for now: the public preview is his playtest build, not a release for other players. *(Edward, intake 2026-12-13)* The priority is smooth, sweeping controller movement, with one-finger touch play kept for when no controller is connected. *(found: README.md, previous AGENTS.md)*
- **Marketing site:** any site for Surrender follows the Meade Street [marketing sites guide](https://github.com/meadestreet/meadestreet-handbook/blob/main/marketing-sites.md). Read it before any site work, and link to it rather than copying it. The game is very much alpha, so the site is not started; the plan is under Marketing site in [agents/roadmap.md](roadmap.md). *(Edward, 2026-12-20)*
- **Stack and runtime targets:** TypeScript, Phaser 3, Vite 7, Vitest. Node 24 in CI and on Raiden. The primary runtime is iPad Safari, followed by desktop browsers. *(found: package.json, .github/workflows/integration-check.yml, README.md)*
- **Test environments:** iPad Safari with an 8BitDo Lite 2 over Bluetooth is the only hardware test. The SN30 Pro is not a test controller. *(Edward, intake 2026-12-13)* The build runs on Raiden and the iPad connects through a Termius port forward. Simulated checks run in headless Chromium at 834 × 1112 and are always reported separately from hardware playtests. *(found: README.md, previous AGENTS.md, agents/log.md)*
- **Commands:**
  - Install: `npm ci`
  - Run: `npm run dev`, or `npm run build` and then `npm exec -- vite preview --host 127.0.0.1 --port 4173 --strictPort`
  - Test: `npm test`
  - Type check: `npm run typecheck` (strict `tsconfig.json` over all of `src`, tests included)
  - Build: `npm run build`
  - Lint: `npm run lint` (ESLint with the recommended JavaScript and typescript-eslint rules)
  - Format: `npm run format` to apply Prettier, `npm run format:check` to check. CI runs lint and the format check before the tests. *(found: package.json, eslint.config.js, .prettierrc.json, .github/workflows/integration-check.yml)*
- **Supported locales:** English now, with more expected later. There is no localization mechanism yet. Keep each module's strings together per section 9, and propose a mechanism before the second locale is added. *(Edward, intake 2026-12-13)*
- **Accessibility target:** WCAG 2.2 AA for the page UI: the touch deck and its service row, and the pause and debrief panels. Fast gameplay is exempt, but the HUD keeps readable contrast. *(Edward, intake 2026-12-13)* Screen-reader support is not required: the game cannot be played without sight, so the score, stage and weapon levels are drawn into the playfield rather than kept as page text. *(Edward, 2026-12-19)* The game ignores the reduced-motion setting: it is constant movement by nature, so sections 6 and 8 on reduced motion do not apply to gameplay. *(Edward, 2026-12-16)*
- **Branch and merge policy:**
  - Work on a branch and open a PR with a verification checklist. Copilot reviews are off. Before merging a significant change, have an independent review agent check it (see Review below). *(Edward, 2026-12-18)*
  - Successful builds on `main` deploy to GitHub Pages automatically, so merge, tag, and deploy only on Edward's explicit OK. Confirm the deployed commit independently after each merge.
  - Use semantic versions for intentional milestones only. During 0.x, a significant feature or breaking change gets a minor increment and a fix or small improvement gets a patch. 1.0.0 is reserved for an approved stable release. Keep build timestamps and commit IDs separate from the version.
  - *(found: previous AGENTS.md, .github/workflows/integration-check.yml)*

## Shmup project rules

These rules carry over from this repository's previous agent instructions. They add to the practices below and take precedence where the two are more specific.

### Start here

Read the [README](../README.md) for controls and the Raiden preview workflow. Read the latest [agent log entry](log.md) before tuning movement or visuals. `src/main.ts` owns the encounter and controller input, `src/beam.ts` owns the traced shapes and glow, and `vite.config.ts` supplies the build identity. Put additional agent documentation in `agents/`.

### Document work as it lands

- Update `agents/log.md` in the same PR as each meaningful change. Include the date, PR or build, rationale, checks actually run, device feedback, and the next unresolved question. Group small iterations together.
- Link references beside the decisions they informed. Identify measured values, player impressions, and implementation choices separately.
- Update `README.md` when controls, setup, or the playtest workflow changes. Keep agent-only handoffs in `agents/` and link them from the log where relevant.

### Verify and release

- Run the production build. For TypeScript changes, run the explicit compiler check listed under Commands from the repository root.
- When asking Edward to playtest, give each test as a clickable link to the live build with the full loadout and the right encounter, such as [Switchyard](https://app.surrendergame.app/?loadout=max&encounter=yard), never as URL arguments for him to type. *(Edward, 2026-12-18)*
- Report simulated checks separately from physical iPad and Lite 2 playtests. Record pending hardware checks in the PR checklist. Preserve stable positions for the playfield, controls, and diagnostics.
- **Review before merging something significant.** Significant means a change to gameplay behaviour, the route, saved values or their keys, the build or CI, or shared code across several modules. Documentation-only changes, wording, and small fixes inside one module skip it. The reviewer is a separate agent that did not write the change. Keep it token friendly: use a smaller model, point it at `git diff origin/main...HEAD` and the files it needs rather than pasting them, ask only the questions that matter for that change, and cap its report at about 250 words of verified findings with file, line and a failure scenario. Fix or answer each finding, note the review in the PR, then merge when CI is green. *(Edward, 2026-12-18)*
- Before a release, review the changes since the previous milestone, align the version metadata and release notes, and verify the relevant tests, CI, and independent reviews. Obtain authorization to merge, tag, or deploy, and confirm the deployment independently afterward.
