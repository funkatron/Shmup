// Seeded flight recordings, for showing that a refactor leaves the game's behaviour unchanged, and
// a combat summary measured from the same seeded flights.
//
//   npm run trace -- record <label> [trace ...]   records every trace (or the named ones)
//   npm run trace -- compare <label> <label>      compares two recordings line by line
//   npm run trace -- list                         names the traces
//   npm run trace -- summary [seed]               prints the combat summary table
//
// Each trace loads the game in headless Chromium at the iPad's 834 × 1112 viewport, seeds
// Math.random, stops Phaser's own loop and steps the scene by hand in fixed 1/60 s frames, logging
// what the frame did. Recordings go to tools/trace/out/<label>/, which git ignores. The usual check
// is to record "before" on the base commit, make the change, record "after" and compare.
//
// The summary flies each district from its practice link, and the Super Warden, once for each
// loadout (every weapon at level 1, at level 2 and at the top level) and each scripted fighter: one
// parked where it arrives, one weaving side to side, both holding the cannon and missile buttons of
// a simulated controller. It prints, for each flight, the most enemy shots in the playfield at once,
// the hits the fighter took, the drones left, and how long each patrol Warden or the Super Warden
// lasted, with the drones that were flying for that fight. The table goes to stdout and is the same
// on every run of one commit; progress and the run time go to stderr. The seed is printed but moves
// nothing in the table today: the game's combat does not read Math.random (only explosion debris
// and sound do), so every cell is a single sample. The table's header states exactly what the
// fighters do and what was held fixed, because the numbers mean nothing without it.
// tools/trace/summary.ts does the counting, the layout and the header's wording.
//
// Playwright is a development dependency, pinned to the version whose Chromium the cloud agent
// sessions already carry. On another machine, `npx playwright install chromium` fetches that browser.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { createServer } from "vite";

const outRoot = "tools/trace/out";
const viewport = { width: 834, height: 1112 };
const frameMs = 1000 / 60;
const flightFrames = 2400;
// Long enough to cross from one district into the next, or from Crown Gate's retreat into the
// Super Warden: the Switchyard begins 120 s into the Neon Port, and the boss arrives 80 s after
// Crown Gate begins. Each crossing flies 10 s into the next stretch.
const crossingFrames = 5400;
const portCrossingFrames = 7800;
const parallelTraces = 4;
const defaultSeed = 777;
// The summary's Super Warden flight ends when it is destroyed, or after this long.
const bossLimitSeconds = 240;
// Every weapon at each of these levels, then at the game's top level.
const summaryLevels = [1, 2];
// The buttons the scripted fighters use, in the standard gamepad layout the game reads: B and Y on
// the 8BitDo Lite 2 fire the cannon and the missiles, and the d-pad steers.
const padButtons = { cannon: 0, missiles: 2, left: 14, right: 15 };
// The weaving fighter turns back this far to each side of where it arrived, in playfield pixels.
const weaveReach = 105;

/** Every recording: the input trace drives the controls, the flight traces log the encounter. */
const traces = {
  input: { kind: "input", query: "encounter=port", seed: 12345 },
  "input-demo": { kind: "input", query: "mode=demo", seed: 12345, demo: true },
  "lock-port": { kind: "flight", encounter: "port", cycles: 0, fire: false },
  "flight-port-ahead": { kind: "flight", encounter: "port", cycles: 0, fire: true },
  "flight-port-free": { kind: "flight", encounter: "port", cycles: 5, fire: true },
  "flight-yard-ahead": { kind: "flight", encounter: "yard", cycles: 0, fire: true },
  "flight-yard-free": { kind: "flight", encounter: "yard", cycles: 5, fire: true },
  "flight-valley-ahead": { kind: "flight", encounter: "valley", cycles: 0, fire: true },
  "flight-valley-free": { kind: "flight", encounter: "valley", cycles: 5, fire: true },
  "flight-reactor-ahead": { kind: "flight", encounter: "reactor", cycles: 0, fire: true },
  "flight-reactor-free": { kind: "flight", encounter: "reactor", cycles: 5, fire: true },
  "flight-boss-ahead": { kind: "flight", encounter: "boss", cycles: 0, fire: true },
  "flight-boss-free": { kind: "flight", encounter: "boss", cycles: 5, fire: true },
  "crossing-port-yard": { kind: "flight", encounter: "port", cycles: 0, fire: true, frames: portCrossingFrames },
  "crossing-crown-boss": { kind: "flight", encounter: "crown", cycles: 0, fire: true, frames: crossingFrames },
  // The only traces in which a hit costs what it does in play: lives, weapon levels, reserves, safe time.
  "survival-yard": { kind: "flight", encounter: "yard", cycles: 0, fire: true, costs: true },
  "survival-crown": { kind: "flight", encounter: "crown", cycles: 0, fire: true, costs: true },
};

/** Replaces Math.random with mulberry32 before the game loads, so every run sees the same numbers. */
function seedPage(seed) {
  let state = seed;
  Math.random = () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // The scene's weapon chips, falling or not: a list once several can fall at once, one sprite before that.
  window.__chipsOf = (scene) => scene.chips ?? [scene.chip];
  window.__pad = null;
  navigator.getGamepads = () => (window.__pad ? [window.__pad] : []);
  // Phaser calls postBoot before it starts its loop. The wrapped step feeds Phaser fixed 1/60 s
  // frames until the scene has created the fighter, then stops, so every recording starts from the
  // same frame however long the page took to load; the trace steps the scene itself from there.
  window.__freezeAfterCreate = (game) => {
    const step = game.step.bind(game);
    let created = false;
    game.step = (time) => {
      if (created) return;
      step(time, 1000 / 60);
      created = Boolean(game.scene.scenes[0]?.ship);
    };
  };
}

async function openGame(browser, baseUrl, query, seed) {
  const errors = [];
  const page = await browser.newPage({ viewport });
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.addInitScript(seedPage, seed);
  // Exposes the game object, and freezes its loop once the scene exists, so the trace steps it.
  await page.route("**/src/main.ts*", async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      "new Phaser.Game({",
      "window.__game = new Phaser.Game({ callbacks: { postBoot: window.__freezeAfterCreate },",
    );
    await route.fulfill({ response, body });
  });
  await page.goto(`${baseUrl}?${query}`);
  await page.waitForFunction(() => window.__game?.scene?.scenes?.[0]?.ship, null, { timeout: 60000 });
  return { page, errors };
}

/** Steers with a fake controller, keys, the touch steer pad and playfield drags; logs the fighter. */
async function recordInput(page, trace) {
  await page.evaluate(() => {
    const scene = window.__game.scene.scenes[0];
    window.__game.loop.sleep();
    scene.invulnerable = true;
    scene.arrival = undefined;
    scene.introTime = 0;
    scene.ship.setPosition(180, 400);
    window.__out = [];
    window.__step = 0;
  });
  const run = (frames, label) =>
    page.evaluate(
      ([frames, label, frameMs]) => {
        const scene = window.__game.scene.scenes[0];
        const round = (v) => Math.round(v * 1000) / 1000;
        window.__out.push("phase " + label);
        for (let i = 0; i < frames; i++) {
          scene.advance(frameMs);
          if (window.__step++ % 3 !== 0) continue;
          const input = scene.playerInput;
          window.__out.push(
            [
              window.__step,
              round(scene.ship.x) + "," + round(scene.ship.y),
              "touch " + input.touch.x + "," + input.touch.y,
              "paused " + scene.paused,
              "formation " + document.getElementById("formation-name").textContent,
              "drag " + JSON.stringify(input.drag ?? null),
            ].join(" "),
          );
        }
      },
      [frames, label, frameMs],
    );
  const pad = (pressed, axes) =>
    page.evaluate(
      ([pressed, axes]) => {
        const buttons = Array.from({ length: 17 }, (_, i) => ({
          pressed: pressed.includes(i),
          value: pressed.includes(i) ? 1 : 0,
        }));
        window.__pad = { connected: true, id: "trace", index: 0, buttons, axes };
      },
      [pressed, axes],
    );
  const key = (type, code, modifiers = {}) =>
    page.evaluate(
      ([type, code, modifiers]) => window.dispatchEvent(new KeyboardEvent(type, { code, ...modifiers })),
      [type, code, modifiers],
    );
  const setDrag = (drag) =>
    page.evaluate((drag) => {
      window.__game.scene.scenes[0].playerInput.drag = drag ?? undefined;
    }, drag);

  if (trace.demo) {
    await run(60 * 40, "demo");
    return page.evaluate(() => window.__out);
  }
  // Controller: each d-pad direction, then the stick around the dial at several reaches.
  for (const buttons of [[12], [15], [13], [14], [12, 15], [14, 13]]) {
    await pad(buttons, [0, 0]);
    await run(20, "dpad " + buttons);
  }
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    for (const reach of [0.2, 0.31, 1]) {
      await pad([], [reach * Math.cos(angle), reach * Math.sin(angle)]);
      await run(6, "stick " + i + " " + reach);
    }
  }
  // Keys override the controller.
  await pad([], [1, 0]);
  for (const code of ["ArrowLeft", "KeyW", "KeyD"]) {
    await key("keydown", code);
    await run(25, "key " + code);
  }
  for (const code of ["ArrowLeft", "KeyW", "KeyD"]) await key("keyup", code);
  await run(10, "keys up");
  // The touch steer pad, shown once no controller is connected.
  await page.evaluate(() => {
    window.__pad = null;
  });
  await run(5, "pad gone");
  const steer = await page.locator("#steer").boundingBox();
  if (steer) {
    const cx = steer.x + steer.width / 2;
    const cy = steer.y + steer.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await run(10, "touch centre");
    for (const [dx, dy] of [
      [0.4, 0],
      [0.3, 0.3],
      [0, -0.45],
      [-0.05, 0.02],
      [-0.4, 0.1],
      [0.1, 0.42],
    ]) {
      await page.mouse.move(cx + dx * steer.width, cy + dy * steer.height);
      await run(15, "touch " + dx + "," + dy);
    }
    await page.mouse.up();
    await run(5, "touch up");
  }
  // A real drag on the playfield canvas.
  const canvas = await page.locator("canvas").boundingBox();
  const ox = canvas.x + canvas.width / 2;
  const oy = canvas.y + canvas.height * 0.6;
  await page.mouse.move(ox, oy);
  await page.mouse.down();
  await run(5, "canvas down");
  for (const [dx, dy] of [
    [20, 0],
    [60, -30],
    [-90, 50],
    [0, 0],
  ]) {
    await page.mouse.move(ox + dx, oy + dy);
    await run(12, "canvas " + dx + "," + dy);
  }
  await page.mouse.up();
  await run(5, "canvas up");
  // Pause and formation keys, a held key across a blur, and a key with a modifier.
  for (const [code, label] of [
    ["KeyC", "formation key"],
    ["KeyP", "pause key"],
    ["KeyP", "unpause"],
  ]) {
    await key("keydown", code);
    await key("keyup", code);
    await run(3, label);
  }
  await key("keydown", "ArrowRight");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await run(10, "blur");
  await key("keydown", "ArrowUp", { ctrlKey: true });
  await run(10, "ctrl up");
  await key("keyup", "ArrowUp");
  // A drag as the drag handler records it, including a resting finger over a held key.
  for (const [x, y] of [
    [0.5, 0],
    [2, -1],
    [0, 0],
  ]) {
    await setDrag({ id: 9, originX: 0, originY: 0, x, y });
    if (x === 0) await key("keydown", "ArrowDown");
    await run(20, "drag " + x + "," + y);
  }
  await key("keyup", "ArrowDown");
  await setDrag(null);
  await run(10, "drag up");
  return page.evaluate(() => window.__out);
}

/**
 * Flies an encounter with the full loadout while the fighter sweeps side to side, logging every
 * frame: drawing calls on the lock overlay, missile plumes, pickups, the stage ink, the Super Warden's
 * meter and beam, new graphics, beams, drones,
 * enemy shots, building and terrain hits, the score, and every tenth frame the kills, Wardens
 * downed and every visible object on the display list.
 */
async function recordFlight(page, trace) {
  return page.evaluate(
    ([trace, frames, frameMs]) => {
      const scene = window.__game.scene.scenes[0];
      window.__game.loop.sleep();
      for (let i = 0; i < 400 && scene.arrival; i++) scene.advance(frameMs);
      // Hits cost nothing unless the trace is about what they cost, so every other trace still flies
      // its whole stretch at the loadout it was given.
      scene.invulnerable = !trace.costs;
      for (let i = 0; i < trace.cycles; i++) scene.cycleFormation();
      const log = ["formation " + document.getElementById("formation-name").textContent];
      const round = (v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v);
      const points = (v) => (Array.isArray(v) ? v.map((p) => round(p.x) + ":" + round(p.y)).join(" ") : round(v));
      const wrap = (target, name, methods, format) => {
        for (const method of methods) {
          const original = target[method].bind(target);
          target[method] = (...args) => {
            log.push(name + method + " " + args.map(format).join(","));
            return original(...args);
          };
        }
      };
      // Every Graphics drawing method the game calls, so no ink drawing goes unlogged.
      const inkMethods = [
        "clear",
        "lineStyle",
        "fillStyle",
        "lineBetween",
        "fillPoints",
        "strokePoints",
        "fillCircle",
        "strokeCircle",
        "fillRect",
        "strokeRect",
        "fillEllipse",
        "strokeEllipse",
        "fillTriangle",
        "strokeTriangle",
        "beginPath",
        "closePath",
        "moveTo",
        "lineTo",
        "arc",
        "slice",
        "fillPath",
        "strokePath",
      ];
      wrap(scene.enemyMissileInk, "enemy.", inkMethods, points);
      wrap(scene.stageInk, "stage.", inkMethods, points);
      wrap(scene.pickupInk, "pickup.", inkMethods, points);
      // The Super Warden's meter and beam inks are made with the scene, before new graphics are logged.
      wrap(scene.bossHandler.meter, "boss.meter.", inkMethods, points);
      wrap(scene.bossHandler.beam, "boss.beam.", inkMethods, points);
      const addGraphics = scene.add.graphics.bind(scene.add);
      scene.add.graphics = (...args) => {
        const ink = addGraphics(...args);
        wrap(ink, "g.", inkMethods, points);
        return ink;
      };
      const overlayMethods = ["clear", "lineStyle", "fillStyle", "beginPath", "arc", "strokePath", "slice", "fillPath"];
      wrap(scene.lockOverlay, "", [...overlayMethods, "lineBetween", "strokeEllipse"], round);
      for (const method of ["damageBuilding", "terrainImpact"]) {
        const original = scene[method].bind(scene);
        scene[method] = (...args) => {
          const described = args.map((v) => (typeof v === "object" ? (v.entry ?? [v.x, v.y].map(round)) : round(v)));
          log.push(method + " " + JSON.stringify(described));
          return original(...args);
        };
      }
      if (trace.fire) scene.playerInput.keysHeld.add("KeyZ");
      const tints = [];
      for (let i = 0; i < frames; i++) {
        scene.ship.x = 180 + 120 * Math.sin(i / 90);
        scene.ship.y = 400;
        scene.time.now = 100000 + i * frameMs;
        scene.advance(frameMs);
        for (const shot of scene.enemyShots) {
          const values = [shot.sprite.x, shot.sprite.y, shot.vx, shot.vy, shot.missileAge ?? -1];
          log.push("shot " + values.map(round).join(","));
        }
        log.push("taken " + scene.stats.hitsTaken + " hits " + scene.stats.hits + " shots " + scene.enemyShots.length);
        for (const d of scene.wing.drones)
          log.push("drone " + [d.x, d.y, d.rotation, d.hp, d.contacts.size].map(round).join(","));
        for (const b of scene.beams.beams) {
          const values = [b.x, b.y, b.dx, b.dy, b.distance, b.hits.size, b.buildings.size];
          log.push("beam " + values.map(round).join(","));
        }
        log.push(
          "stats " + JSON.stringify(scene.stats.beams) + " " + scene.stats.hits + " " + scene.beams.beams.length,
        );
        log.push("score " + scene.score);
        if (trace.costs) {
          const { lives, fighter } = scene.run;
          const values = [lives, scene.wing.reserves, fighter.cannonLevel, fighter.missileLevel, fighter.safeSeconds];
          log.push("survival " + values.map(round).join(","));
        }
        if (i % 10 !== 0) continue;
        const [firstChip, ...furtherChips] = window.__chipsOf(scene);
        log.push("frame " + i + " chip " + firstChip.visible + " " + firstChip.texture.key);
        // Further chips are numbered from 2 and logged only while they fall, so a flight that never
        // has two at once records the same lines however many the scene holds.
        furtherChips.forEach((chip, index) => {
          if (chip.visible) log.push("chip" + (index + 2) + " " + chip.texture.key);
        });
        log.push("kills " + JSON.stringify(scene.stats.killsByClass) + " wardens " + scene.stats.wardens);
        // Hidden objects are skipped: the hidden fold layer keeps the wall-clock scroll from before
        // the trace stopped Phaser's loop, which would differ between runs. The lines are sorted
        // because Phaser reorders the display list by depth only when it renders, which the trace
        // never does, so the list's order depends on whether a render ran before the loop froze.
        const objects = [];
        for (const o of scene.children.list) {
          if (!o.visible) continue;
          const values = [o.x, o.y, o.rotation, o.alpha, o.scaleX, o.scaleY].map(round);
          objects.push("object " + o.type + " " + (o.texture?.key ?? "-") + " " + values.join(","));
        }
        log.push(...objects.sort());
        for (const [missile] of scene.missiles) tints.push(i + " " + missile.tintTopLeft);
      }
      return log.concat(tints);
    },
    [trace, trace.frames ?? flightFrames, frameMs],
  );
}

async function recordOne(browser, baseUrl, name, folder) {
  const trace = traces[name];
  const query = trace.kind === "input" ? trace.query : `loadout=max&encounter=${trace.encounter}`;
  const { page, errors } = await openGame(browser, baseUrl, query, trace.seed ?? defaultSeed);
  const lines = trace.kind === "input" ? await recordInput(page, trace) : await recordFlight(page, trace);
  await page.close();
  lines.push("errors " + JSON.stringify(errors));
  writeFileSync(join(folder, `${name}.txt`), lines.join("\n") + "\n");
  console.log(`${name}: ${lines.length} lines${errors.length ? `, ${errors.length} page errors` : ""}`);
  return errors.length === 0;
}

/** Starts the game's dev server and headless Chromium, runs `work` with them, and closes both. */
async function withGame(work) {
  const { chromium } = createRequire(import.meta.url)("playwright");
  const server = await createServer({
    server: { host: "127.0.0.1", port: 5199, strictPort: false },
    logLevel: "error",
  });
  await server.listen();
  const baseUrl = server.resolvedUrls.local[0];
  const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    return await work({ browser, baseUrl, server });
  } finally {
    await browser.close();
    await server.close();
  }
}

/** Runs `job` on every item, `parallelTraces` at a time, and returns the results in the items' order. */
async function inParallel(items, job) {
  const results = [];
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await job(items[index]);
    }
  };
  await Promise.all(Array.from({ length: parallelTraces }, worker));
  return results;
}

async function record(label, names) {
  const unknown = names.filter((name) => !(name in traces));
  if (unknown.length) throw new Error(`Unknown trace: ${unknown.join(", ")}. Run "npm run trace -- list".`);
  const folder = join(outRoot, label);
  mkdirSync(folder, { recursive: true });
  const clean = await withGame(({ browser, baseUrl }) =>
    inParallel(names, (name) => recordOne(browser, baseUrl, name, folder)),
  );
  console.log(`Recorded in ${folder}`);
  return clean.every(Boolean);
}

/**
 * Flies one flight of the combat summary and returns what each frame left behind, for
 * tools/trace/summary.ts to count: the enemy shots inside the playfield, the hits taken so far, the
 * drones flying, and the heavy target's hit points and whether it is out. The fighter is flown through a simulated
 * controller, so its cannon pods and drones follow it as they do in play. Each frame, before the
 * game steps, any pickup is taken off the field, so the loadout stays as it was set.
 */
async function flySummary(page, flight) {
  return page.evaluate(
    ([flight, frameMs, padButtons]) => {
      const scene = window.__game.scene.scenes[0];
      window.__game.loop.sleep();
      for (let i = 0; i < 400 && scene.arrival; i++) scene.advance(frameMs);
      // The game's own playtest call: ?loadout=max and the tune panel set the fighter through it.
      scene.setLoadout(flight.loadout);
      // The summary measures each loadout over the whole flight, so hits are counted and cost nothing.
      scene.invulnerable = true;
      const handlers = { patrol: scene.patrolHandler, boss: scene.bossHandler };
      const heavy = handlers[flight.heavy] ?? null;
      const start = { x: scene.ship.x, y: scene.ship.y };
      const before = { hitsTaken: scene.stats.hitsTaken, terrainHits: scene.stats.terrainHits };
      const flown = { minX: start.x, maxX: start.x, minY: start.y, maxY: start.y };
      const inPlayfield = ({ sprite }) =>
        sprite.x >= 0 && sprite.x <= flight.playfield.width && sprite.y >= 0 && sprite.y <= flight.playfield.height;
      const samples = [];
      let heading = 1;
      let heavyArrived = false;
      for (let i = 0; i < flight.frames; i++) {
        const held = [padButtons.cannon, padButtons.missiles];
        if (flight.reach) {
          if (scene.ship.x >= start.x + flight.reach) heading = -1;
          if (scene.ship.x <= start.x - flight.reach) heading = 1;
          held.push(heading > 0 ? padButtons.right : padButtons.left);
        }
        const buttons = Array.from({ length: 17 }, (_, button) => ({
          pressed: held.includes(button),
          value: held.includes(button) ? 1 : 0,
        }));
        window.__pad = { connected: true, id: "trace", index: 0, buttons, axes: [0, 0] };
        for (const chip of window.__chipsOf(scene)) chip.setVisible(false);
        scene.time.now = 100000 + i * frameMs;
        scene.advance(frameMs);
        const out = Boolean(heavy?.sprite.visible);
        samples.push({
          shots: scene.enemyShots.filter(inPlayfield).length,
          hitsTaken: scene.stats.hitsTaken - before.hitsTaken,
          terrainHits: scene.stats.terrainHits - before.terrainHits,
          drones: scene.wing.drones.length,
          heavy: heavy ? { onScreen: out, hp: heavy.hp } : null,
          crowd: scene.crowdSample(),
        });
        flown.minX = Math.min(flown.minX, scene.ship.x);
        flown.maxX = Math.max(flown.maxX, scene.ship.x);
        flown.minY = Math.min(flown.minY, scene.ship.y);
        flown.maxY = Math.max(flown.maxY, scene.ship.y);
        // Stepped by hand, the scene would bring a destroyed Super Warden straight back.
        if (flight.endsWithHeavy && heavyArrived && !out) break;
        heavyArrived ||= out;
      }
      return { samples, start, flown, formation: scene.strip.name, chips: scene.stats.chips };
    },
    [flight, frameMs, padButtons],
  );
}

/** The commit the summary measured, and whether the game or this tool had uncommitted changes. */
function measuredCommit() {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
  const changed = git("status", "--porcelain", "--", "src", "tools/trace");
  return git("rev-parse", "--short=7", "HEAD") + (changed ? " with uncommitted changes in src or tools/trace" : "");
}

/**
 * The table's rows from the game's own route (src/meridian.ts), so the table follows the route as it
 * changes: every district for its whole length, with its patrol Warden where it has one, then the
 * Super Warden until it is destroyed.
 */
function summaryRows(meridian, names) {
  const districts = meridian.districtStarts.map((district, index) => ({
    name: meridian.districts[district.id].name,
    encounter: district.id,
    seconds: (meridian.districtStarts[index + 1]?.time ?? meridian.routeSeconds) - district.time,
    endsAtKill: false,
    heavy: meridian.route.some((pass) => pass.id === district.id && pass.patrol) ? "patrol" : null,
  }));
  const boss = { name: names.bossRow, encounter: "boss", seconds: bossLimitSeconds, endsAtKill: true, heavy: "boss" };
  return [...districts, boss];
}

/** Flies every row with each loadout and scripted fighter, and returns the flights with what they measured. */
async function flySummaryFlights({ browser, baseUrl, server }, seed) {
  const frameSeconds = frameMs / 1000;
  const meridian = await server.ssrLoadModule("/src/meridian.ts");
  const { maxWeaponLevel } = await server.ssrLoadModule("/src/rules.ts");
  const { playfieldWidth, playfieldHeight } = await server.ssrLoadModule("/src/resolution.ts");
  const { flightSpeed } = await server.ssrLoadModule("/src/steering.ts");
  const table = await server.ssrLoadModule("/tools/trace/summary.ts");
  const names = table.summaryNames;
  const rows = summaryRows(meridian, names);
  const levels = [...summaryLevels, maxWeaponLevel];
  const fighters = [
    { name: names.fighters.parked, reach: 0 },
    { name: names.fighters.weaving, reach: weaveReach },
  ];
  const flights = fighters.flatMap((fighter) =>
    rows.flatMap((row) => levels.map((level) => ({ fighter, row, level }))),
  );
  const results = await inParallel(flights, async ({ fighter, row, level }) => {
    const { page, errors } = await openGame(browser, baseUrl, `encounter=${row.encounter}`, seed);
    const result = await flySummary(page, {
      frames: Math.round(row.seconds / frameSeconds),
      loadout: { cannon: level, missiles: level, drones: level },
      heavy: row.heavy,
      endsWithHeavy: row.endsAtKill,
      reach: fighter.reach,
      playfield: { width: playfieldWidth, height: playfieldHeight },
    });
    await page.close();
    const seconds = Math.round(result.samples.length * frameSeconds * 10) / 10;
    console.error(`${fighter.name}, ${row.name}, ${names.loadout(level)}: ${seconds} s flown`);
    return { ...result, errors, run: table.summarizeRun(result.samples, frameSeconds) };
  });
  const flown = flights.map((flight, index) => ({ ...flight, ...results[index] }));
  return { rows, levels, fighters, flightSpeed, table, flown };
}

/**
 * Stops the summary where a flight broke what the header states: that the parked fighter stays
 * where it arrives, and that no loadout grows.
 */
function checkSummaryFlights(parked, flown) {
  const { start } = parked[0];
  const still = (flight) =>
    [flight.flown.minX, flight.flown.maxX].every((x) => x === start.x) &&
    [flight.flown.minY, flight.flown.maxY].every((y) => y === start.y);
  if (!parked.every(still)) throw new Error("The parked fighter moved.");
  if (flown.some((flight) => flight.chips > 0)) throw new Error("A fighter collected a pickup, so its loadout grew.");
}

/**
 * Flies every district and the Super Warden with each loadout and scripted fighter, and prints the
 * combat summary. tools/trace/summary.ts words the header from the facts gathered here.
 */
async function summary(seed) {
  const started = Date.now();
  const { rows, levels, fighters, flightSpeed, table, flown } = await withGame((game) => flySummaryFlights(game, seed));
  const names = table.summaryNames;
  const [parked, weaving] = fighters.map((fighter) => flown.filter((flight) => flight.fighter === fighter));
  checkSummaryFlights(parked, flown);
  const facts = {
    commit: measuredCommit(),
    seed,
    frameSeconds: frameMs / 1000,
    viewport,
    bossLimitSeconds,
    formation: parked[0].formation,
    parkedAt: parked[0].start,
    weave: {
      speed: flightSpeed,
      reach: weaveReach,
      left: Math.min(...weaving.map((flight) => flight.flown.minX)),
      right: Math.max(...weaving.map((flight) => flight.flown.maxX)),
    },
  };
  const sections = fighters.map((fighter) => ({
    title: fighter.name,
    rows: rows.map((row) => ({
      name: row.name,
      seconds: row.seconds,
      endsAtKill: row.endsAtKill,
      target: names.targets[row.heavy] ?? null,
      runs: flown.filter((flight) => flight.fighter === fighter && flight.row === row).map((flight) => flight.run),
    })),
  }));
  const loadouts = levels.map((level) => names.loadout(level));
  console.log(table.formatSummary(facts, loadouts, sections));
  console.error(`${flown.length} flights in ${Math.round((Date.now() - started) / 1000)} s`);
  const errors = flown.flatMap((flight) => flight.errors);
  for (const error of errors) console.error(`page error: ${error}`);
  return errors.length === 0;
}

/** Reports each trace as identical, or the first line where the two recordings part. */
function compare(first, second) {
  const recordings = (label) => readdirSync(join(outRoot, label)).filter((file) => file.endsWith(".txt"));
  const firstFiles = recordings(first);
  const secondFiles = recordings(second);
  let same = true;
  for (const file of [...new Set([...firstFiles, ...secondFiles])].sort()) {
    const missing = [first, second].filter((label, i) => ![firstFiles, secondFiles][i].includes(file));
    if (missing.length) {
      console.log(`${file}: missing from ${missing[0]}`);
      same = false;
      continue;
    }
    const lines = readFileSync(join(outRoot, first, file), "utf8").split("\n");
    const other = readFileSync(join(outRoot, second, file), "utf8").split("\n");
    const index = lines.findIndex((line, i) => line !== other[i]);
    const differs = index !== -1 || lines.length !== other.length;
    if (!differs) {
      console.log(`${file}: identical (${lines.length} lines)`);
      continue;
    }
    same = false;
    const at = index === -1 ? Math.min(lines.length, other.length) : index;
    console.log(`${file}: differs at line ${at + 1}`);
    console.log(`  ${first}: ${lines[at] ?? "(end)"}`);
    console.log(`  ${second}: ${other[at] ?? "(end)"}`);
  }
  return same;
}

const [command, ...rest] = process.argv.slice(2);
if (command === "record" && rest.length) {
  const [label, ...names] = rest;
  process.exitCode = (await record(label, names.length ? names : Object.keys(traces))) ? 0 : 1;
} else if (command === "compare" && rest.length === 2) {
  process.exitCode = compare(rest[0], rest[1]) ? 0 : 1;
} else if (command === "list") {
  for (const name of Object.keys(traces)) console.log(name);
} else if (command === "summary" && rest.length <= 1 && /^\d+$/.test(rest[0] ?? String(defaultSeed))) {
  process.exitCode = (await summary(Number(rest[0] ?? defaultSeed))) ? 0 : 1;
} else {
  console.log("Usage: npm run trace -- record <label> [trace ...] | compare <label> <label> | list | summary [seed]");
  process.exitCode = 1;
}
