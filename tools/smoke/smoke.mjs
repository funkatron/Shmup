// Browser smoke test: opens the built game in headless Chromium and fails if it does not start
// and keep flying. CI runs it after the build and before the deploy, so a flight that throws in
// the browser never reaches the public preview.
//
//   npm run build && npm run smoke
//
// It serves dist/ with Vite's preview server and opens two flights at the iPad's 834 × 1112
// viewport, and then the title twice. The first flies `longFlightFrames` frames of the Switchyard in tune mode at render scale 1,
// invulnerable, because nobody steers it and a lost run stops at its tally. Each
// frame is at least 1/60 s of game time, so that is the arrival and several seconds of combat,
// patrol Warden included; scale 1 keeps software rendering near 30 frames a second, where the
// default scale manages about 7. It also waits for tune mode's frame meter, which only reports once
// the frame loop has flown a full second. The second is a plain flight at the default scale. The last one
// is lost on purpose, and its initials are given with a simulated controller. After them the title is left alone
// until attract mode's demo has been flown, which must save nothing.
//
// A flight passes when the playfield canvas exists, the build line is written (the scene's
// create() ran), the page drew its frames, the playfield was still changing at the end (the game's
// own loop is alive, not paused or stopped), and no page error or console error was seen.
// Warnings, such as Chromium's audio-gesture and GPU notices, do not fail it. A page stuck in a
// loop cannot answer at all, so each flight also has a deadline kept on this side.
//
// Playwright is pinned in package.json to the version whose Chromium the cloud agent sessions
// already carry, so this and tools/trace run there without a download. Elsewhere,
// `npx playwright install chromium` fetches the matching browser once.
import { existsSync } from "node:fs";
import { chromium } from "playwright";
import { preview } from "vite";

const viewport = { width: 834, height: 1112 };
const longFlightFrames = 600;
const shortFlightFrames = 30;
/** Frames the title is left showing before Enter is pressed. */
const titleFrames = 20;
/** Frames that are at least the two seconds the pause button is held for its menu. */
const menuHoldFrames = 130;
/** Frames between the two pictures that must differ: the scenery scrolls on every frame. */
const framesBetweenPictures = 10;
const startTimeoutMs = 60_000;
const flyTimeoutMs = 180_000;
const flightDeadlineMs = 300_000;
const closeDeadlineMs = 10_000;
const playfield = "#flight canvas";
const builtPage = "dist/index.html";
/** Frames that are at least the tally's lines coming in, which take nothing that is pressed. */
const tallyFrames = 150;
/** The controller's buttons by their standard numbers: the cannon also chooses in a menu. */
const padButtons = { cannon: 0, start: 9, up: 12 };
/** One high score, so that any score at all makes the list of ten. */
const shortList = [{ initials: "SUR", score: 100000 }];
/** The initials given before that flight, which must be offered again. */
const earlierInitials = "EDF";
/** A high score as it was saved before the list of ten, for the flight from the title to find. */
const earlierHighScore = "162100";

/** Frames that are at least ten seconds, well past the fly-in, after which a flight that teaches shows its panel. */
const pilotFrames = 600;
/** The title's wait and the whole of attract mode's demo are 65 s of game time, and the lessons come 28 s later. */
const attractTimeoutMs = 240_000;

/** The flights to open: `frameMeter` waits for the tune panel's frame readout; `invulnerable` saves that switch on. */
const flights = [
  {
    name: "tune flight",
    query: "tune&loadout=max&encounter=yard&res=1",
    frames: longFlightFrames,
    frameMeter: true,
    invulnerable: true,
  },
  { name: "flight", query: "loadout=max&encounter=yard", frames: shortFlightFrames, frameMeter: false },
  // The game's bare address opens the title; Enter starts a flight from it, and the pause menu
  // goes back to it, without loading the page again. Scale 1, because the pause button is held for 130 frames.
  // It starts with a high score saved before there was a list, which must head the list and outlast the quit flight.
  { name: "flight from the title", query: "res=1", frames: shortFlightFrames, frameMeter: false, fromTitle: true },
  // One life, flown straight up with the cannon held until something ends it.
  { name: "high score's initials", query: "res=1", ranked: true },
  { name: "attract mode", query: "res=1", leftAlone: true },
];

/** Rejects when `work` has not settled after `ms`, as when the page is stuck and cannot answer. */
function within(ms, what, work) {
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what} did not finish in ${ms / 1000} s`)), ms);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

/** Resolves in the page once it has drawn `frames` more frames. */
const drawFrames = (page, frames) =>
  page.evaluate(
    ([frames, timeoutMs]) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`fewer than ${frames} frames drawn`)), timeoutMs);
        let drawn = 0;
        const tick = () => {
          if (++drawn < frames) return requestAnimationFrame(tick);
          clearTimeout(timer);
          resolve(drawn);
        };
        requestAnimationFrame(tick);
      }),
    [frames, flyTimeoutMs],
  );

/** Holds `buttons` on the simulated controller, and no others, for `frames` frames. */
async function holdPad(page, buttons, frames) {
  await page.evaluate((held) => (window.smokeButtons = held), buttons);
  await drawFrames(page, frames);
}

const readList = (page) => page.evaluate(() => JSON.parse(window.localStorage.getItem("surrender.scores.v1")));

/** Loses a flight that makes the high scores, and gives its initials, all with a controller. */
async function rankOn(page, baseUrl, flight) {
  await page.addInitScript(
    ([scores, initials]) => {
      window.localStorage.setItem("surrender.initials.v1", initials);
      window.localStorage.setItem("surrender.scores.v1", JSON.stringify(scores));
      window.localStorage.setItem("surrender.options.v1", JSON.stringify({ lives: 1 }));
      window.smokeButtons = [];
      const buttons = () =>
        Array.from({ length: 17 }, (_, i) => {
          const pressed = window.smokeButtons.includes(i);
          return { pressed, touched: pressed, value: Number(pressed) };
        });
      const pad = { id: "smoke test", mapping: "standard", connected: true, axes: [0, 0, 0, 0] };
      navigator.getGamepads = () => [{ ...pad, buttons: buttons() }];
    },
    [shortList, earlierInitials],
  );
  await page.goto(`${baseUrl}?${flight.query}`);
  await page.waitForSelector(playfield, { timeout: startTimeoutMs });
  const { cannon, start, up } = padButtons;
  await holdPad(page, [], titleFrames);
  await holdPad(page, [start], 2);
  await holdPad(page, [cannon, up], 1);
  await page.waitForFunction(
    (length) => JSON.parse(window.localStorage.getItem("surrender.scores.v1")).length > length,
    shortList.length,
    { timeout: flyTimeoutMs },
  );
  const offered = (await readList(page))[1];
  // The cannon is still held as the initials come up, and must give none of them.
  await drawFrames(page, tallyFrames);
  for (const button of [up, cannon, cannon, up, cannon]) {
    await holdPad(page, [], 2);
    await holdPad(page, [button], 2);
  }
  const named = (await readList(page))[1];
  if (offered.initials !== earlierInitials || named.initials !== "FDG" || named.score !== offered.score)
    throw new Error(`the initials went wrong: ${JSON.stringify({ offered, named })}`);
  const last = await page.evaluate(() => window.localStorage.getItem("surrender.initials.v1"));
  if (last !== named.initials) throw new Error(`the initials given last were saved as ${last}`);
}

const readSaved = (page) => page.evaluate(() => JSON.stringify(Object.entries(window.localStorage).sort()));

/**
 * Leaves the title alone through its demo, which must save nothing, and back at the title until the lessons, which a
 * press must end.
 */
async function watchAttract(page, baseUrl, flight) {
  await page.goto(`${baseUrl}?${flight.query}`);
  await page.waitForSelector("#deck.on-title", { timeout: startTimeoutMs });
  const before = await readSaved(page);
  await page.waitForSelector("#deck:not(.on-title)", { timeout: attractTimeoutMs, state: "attached" });
  // The pilot's demo teaches nothing. A flight that teaches shows its panel as it begins.
  await drawFrames(page, pilotFrames);
  if (await page.locator("#lesson").isVisible()) throw new Error("attract mode's demo opened with the lessons");
  await page.waitForSelector("#deck.on-title", { timeout: attractTimeoutMs, state: "attached" });
  const after = await readSaved(page);
  if (after !== before) throw new Error(`the demo changed what is saved, from ${before} to ${after}`);
  await page.waitForSelector("#lesson", { timeout: attractTimeoutMs, state: "visible" });
  await page.keyboard.press("Enter");
  await page.waitForSelector("#deck.on-title", { timeout: startTimeoutMs, state: "attached" });
  if ((await page.evaluate(() => window.performance.getEntriesByType("navigation").length)) !== 1)
    throw new Error("attract mode loaded the page again");
}

/** Flies one flight on `page`; throws at the first step that does not happen. */
async function flyOn(page, baseUrl, flight) {
  if (flight.invulnerable)
    await page.addInitScript(() => window.localStorage.setItem("shmup.tuning", JSON.stringify({ invulnerable: true })));
  // Before the page opens: the title reads what is saved as it starts.
  if (flight.fromTitle)
    await page.addInitScript((score) => window.localStorage.setItem("surrender.highScore.v1", score), earlierHighScore);
  await page.goto(`${baseUrl}?${flight.query}`);
  await page.waitForSelector(playfield, { timeout: startTimeoutMs });
  if (flight.fromTitle) {
    await drawFrames(page, titleFrames);
    if (await page.evaluate(() => document.getElementById("build")?.textContent?.trim()))
      throw new Error("the bare address started a flight without the title");
    await page.keyboard.press("Enter");
  }
  await page.waitForFunction(() => document.getElementById("build")?.textContent?.trim(), null, {
    timeout: startTimeoutMs,
  });
  await drawFrames(page, flight.frames);
  if (flight.frameMeter) {
    await page.waitForFunction(() => document.getElementById("frames")?.textContent?.trim(), null, {
      timeout: flyTimeoutMs,
    });
  }
  const before = await page.locator(playfield).screenshot();
  await drawFrames(page, framesBetweenPictures);
  const after = await page.locator(playfield).screenshot();
  if (before.equals(after)) throw new Error("the playfield stopped changing");
  if (flight.fromTitle) await quitToTitle(page);
  if (flight.fromTitle) await checkScores(page);
  if (flight.fromTitle && (await page.evaluate(() => window.performance.getEntriesByType("navigation").length)) !== 1)
    throw new Error("starting from the title loaded the page again");
}

/**
 * Leaves the flight by its pause menu: P held for two seconds of game time, which every frame is at least 1/60 s of,
 * then the last row and Yes.
 */
async function quitToTitle(page) {
  await page.keyboard.down("KeyP");
  await drawFrames(page, menuHoldFrames);
  await page.keyboard.up("KeyP");
  for (const key of ["ArrowDown", "ArrowDown", "Enter", "ArrowDown", "Enter"]) {
    await drawFrames(page, 2);
    await page.keyboard.press(key);
  }
  await page.waitForSelector("#deck.on-title", { timeout: startTimeoutMs });
}

/** The saved high scores are the ten presets headed by the earlier high score: a flight that is quit enters nothing. */
async function checkScores(page) {
  const scores = await page.evaluate(() => JSON.parse(window.localStorage.getItem("surrender.scores.v1") ?? "null"));
  const first = scores?.[0];
  if (scores?.length !== 10 || first.initials !== "YOU" || String(first.score) !== earlierHighScore)
    throw new Error(`the high scores are not the presets under the earlier high score: ${JSON.stringify(scores)}`);
}

/** Opens one flight and returns what went wrong; an empty list is a pass. */
async function fly(browser, baseUrl, flight) {
  const problems = [];
  const page = await browser.newPage({ viewport });
  page.on("pageerror", (error) => problems.push(`page error: ${error}`));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console error: ${message.text()}`);
  });
  try {
    const open = flight.ranked ? rankOn : flight.leftAlone ? watchAttract : flyOn;
    await within(flightDeadlineMs, flight.name, open(page, baseUrl, flight));
  } catch (error) {
    problems.push(String(error));
  }
  // A stuck page may not close either; closing the browser afterwards ends it.
  await within(closeDeadlineMs, "closing the page", page.close()).catch(() => {});
  return problems;
}

if (!existsSync(builtPage)) {
  console.error(`${builtPage} is missing. Run "npm run build" first.`);
  process.exit(1);
}
const server = await preview({ preview: { host: "127.0.0.1", port: 4174 }, logLevel: "error" });
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
let failed = false;
try {
  const baseUrl = server.resolvedUrls.local[0];
  for (const flight of flights) {
    const problems = await fly(browser, baseUrl, flight);
    console.log(`${flight.name}: ${problems.length ? "FAILED" : "ok"}`);
    for (const problem of problems) console.log(`  ${problem}`);
    failed ||= problems.length > 0;
  }
} finally {
  await browser.close();
  await server.close();
}
process.exitCode = failed ? 1 : 0;
