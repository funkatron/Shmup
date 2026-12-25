// Browser smoke test: opens the built game in headless Chromium and fails if it does not start
// and keep flying. CI runs it after the build and before the deploy, so a flight that throws in
// the browser never reaches the public preview.
//
//   npm run build && npm run smoke
//
// It serves dist/ with Vite's preview server and opens two flights at the iPad's 834 × 1112
// viewport. The first flies `longFlightFrames` frames of the Switchyard at render scale 1. Each
// frame is at least 1/60 s of game time, so that is the arrival and several seconds of combat,
// patrol Warden included; scale 1 keeps software rendering near 30 frames a second, where the
// default scale manages about 7. The second opens tune mode at the default scale and waits for
// its frame meter, which only reports once the frame loop has flown a full second.
//
// A flight passes when the playfield canvas exists, the build line is written (the scene's
// create() ran), its frames were drawn, and no page error or console error was seen. Warnings,
// such as Chromium's audio-gesture and GPU notices, do not fail it.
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
const startTimeoutMs = 60_000;
const flyTimeoutMs = 180_000;
const builtPage = "dist/index.html";

/** The flights to open: `frameMeter` waits for the tune panel's frame readout as well. */
const flights = [
  { name: "flight", query: "loadout=max&encounter=yard&res=1", frames: longFlightFrames, frameMeter: false },
  { name: "tune flight", query: "tune&loadout=max&encounter=yard", frames: shortFlightFrames, frameMeter: true },
];

/** Opens one flight and returns what went wrong; an empty list is a pass. */
async function fly(browser, baseUrl, flight) {
  const problems = [];
  const page = await browser.newPage({ viewport });
  page.on("pageerror", (error) => problems.push(`page error: ${error}`));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console error: ${message.text()}`);
  });
  try {
    await page.goto(`${baseUrl}?${flight.query}`);
    await page.waitForSelector("#flight canvas", { timeout: startTimeoutMs });
    await page.waitForFunction(() => document.getElementById("build")?.textContent?.trim(), null, {
      timeout: startTimeoutMs,
    });
    await page.evaluate(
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
      [flight.frames, flyTimeoutMs],
    );
    if (flight.frameMeter) {
      await page.waitForFunction(() => document.getElementById("frames")?.textContent?.trim(), null, {
        timeout: flyTimeoutMs,
      });
    }
  } catch (error) {
    problems.push(String(error));
  }
  await page.close();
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
