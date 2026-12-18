// Seeded flight recordings, for showing that a refactor leaves the game's behaviour unchanged.
//
//   npm run trace -- record <label> [trace ...]   records every trace (or the named ones)
//   npm run trace -- compare <label> <label>      compares two recordings line by line
//   npm run trace -- list                         names the traces
//
// Each trace loads the game in headless Chromium at the iPad's 834 × 1112 viewport, seeds
// Math.random, stops Phaser's own loop and steps the scene by hand in fixed 1/60 s frames, logging
// what the frame did. Recordings go to tools/trace/out/<label>/, which git ignores. The usual check
// is to record "before" on the base commit, make the change, record "after" and compare.
//
// Playwright is not a project dependency: the cloud sessions have it installed globally, and on
// another machine `npm install --no-save playwright && npx playwright install chromium` provides it.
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
        if (i % 10 !== 0) continue;
        log.push("frame " + i + " chip " + scene.chip.visible + " " + scene.chip.texture.key);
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
  const { page, errors } = await openGame(browser, baseUrl, query, trace.seed ?? 777);
  const lines = trace.kind === "input" ? await recordInput(page, trace) : await recordFlight(page, trace);
  await page.close();
  lines.push("errors " + JSON.stringify(errors));
  writeFileSync(join(folder, `${name}.txt`), lines.join("\n") + "\n");
  console.log(`${name}: ${lines.length} lines${errors.length ? `, ${errors.length} page errors` : ""}`);
  return errors.length === 0;
}

async function record(label, names) {
  const unknown = names.filter((name) => !(name in traces));
  if (unknown.length) throw new Error(`Unknown trace: ${unknown.join(", ")}. Run "npm run trace -- list".`);
  const folder = join(outRoot, label);
  mkdirSync(folder, { recursive: true });
  const { chromium } = createRequire(import.meta.url)("playwright");
  const server = await createServer({
    server: { host: "127.0.0.1", port: 5199, strictPort: false },
    logLevel: "error",
  });
  await server.listen();
  const baseUrl = server.resolvedUrls.local[0];
  const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  let clean = true;
  try {
    const queue = [...names];
    const worker = async () => {
      while (queue.length) clean = (await recordOne(browser, baseUrl, queue.shift(), folder)) && clean;
    };
    await Promise.all(Array.from({ length: parallelTraces }, worker));
  } finally {
    await browser.close();
    await server.close();
  }
  console.log(`Recorded in ${folder}`);
  return clean;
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
} else {
  console.log("Usage: npm run trace -- record <label> [trace ...] | compare <label> <label> | list");
  process.exitCode = 1;
}
