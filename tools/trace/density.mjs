// How many enemies are on screen, on average, over each district and the whole route, at weapon levels 4, 2 and 1.
//
//   npm run density
//
// Edward's floor, 2026-12-29: "25% less density overall than we had yesterday. No less than that." Yesterday's
// build as he flew it (8847bf9) measured 2.38, 4.05 and 5.82 here, so the route may not fall below the floors
// printed beside each result. Ground enemies count; cruise missiles and the Super Warden do not.
//
// Each flight is simulated in headless Chromium at a fixed step. A scripted pilot holds the cannon, and chases the
// enemy nearest the foot of the screen, so it clears more than the trace summary's weaving one. It never dodges.
import { chromium } from "playwright";
import { createServer } from "vite";

// Lowered from 1.79, 3.04 and 4.37 on 2026-12-30: Edward kept his lighter Tune run, which measures 1.06, 1.74 and 2.85.
const floors = { 4: 1.0, 2: 1.65, 1: 2.7 };
// The mix, 2026-12-29: "I killed 1000 scouts and less than 10 of other enemy types. We need much more
// diversity", and "Tracks the numbers of enemy types to ensure diversity". Of the ships the pilot shoots down in
// the air, scouts may be no more than this share, and each other type must be shot down at least this often
// over the route, at every weapon level.
const mostScoutShare = 0.6;
const fewest = { raider: 30, frigate: 12, striker: 100, stalker: 30, carrier: 10 };
// A pilot with weaker weapons shoots down fewer of everything.
const reach = { 4: 1, 2: 0.6, 1: 0.3 };
const flyingKinds = ["scout", "raider", "frigate", "carrier", "striker", "stalker", "patrol", "reaper"];
const districts = [
  ["port", 120],
  ["yard", 80],
  ["valley", 80],
  ["reactor", 80],
  ["crown", 77],
];
const port = 4197;
const server = await createServer({ server: { host: "127.0.0.1", port }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
for (const lo of [4, 2, 1]) {
  const row = await Promise.all(
    districts.map(async ([enc, secs]) => {
      const page = await browser.newPage({ viewport: { width: 834, height: 1112 } });
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.route("**/src/main.ts*", async (r) => {
        const response = await r.fetch();
        await r.fulfill({
          response,
          body: (await response.text()).replace("new Phaser.Game({", "window.__game = new Phaser.Game({"),
        });
      });
      await page.goto(`http://127.0.0.1:${port}/?encounter=${enc}&res=1`);
      await page.waitForFunction(() => window.__game?.scene?.scenes?.[0]?.ship, null, { timeout: 60000 });
      const o = await page.evaluate(
        ([secs, lo]) => {
          const g = window.__game,
            s = g.scene.scenes[0];
          g.loop.sleep();
          s.invulnerable = true;
          const dt = 1000 / 60;
          for (let i = 0; i < 400 && s.arrival; i++) s.advance(dt);
          s.setLoadout({ cannon: lo, missiles: lo, drones: lo });
          s.playerInput.keysHeld.add("KeyZ");
          let air = 0,
            ground = 0,
            shots = 0,
            empty = 0,
            most = 0,
            run = 0,
            long = 0;
          const h0 = s.stats.hitsTaken;
          const k0 = { ...s.stats.killsByClass };
          // What struck the fighter, by the scene's own name for it.
          const struck = {};
          const strike = s.strikeFighter.bind(s);
          s.strikeFighter = (source) => {
            struck[source] = (struck[source] ?? 0) + 1;
            strike(source);
          };
          for (let i = 0; i < secs * 60; i++) {
            const vis = [...new Set([...s.actors, ...s.stalkerHandler.stalkers.map((k) => k.sprite)])].filter(
              (a) =>
                a.visible &&
                a.y > 0 &&
                a.y < 480 &&
                a.x > 0 &&
                a.x < 360 &&
                !s.cruiseHandler.owns(a) &&
                !s.bossHandler.owns(a),
            );
            const gr = vis.filter((a) => s.bastionHandler.owns(a) || s.groundHandler.owns(a)).length,
              ar = vis.length - gr;
            const tgt = vis.filter((a) => a.y < s.ship.y).sort((a, b) => b.y - a.y)[0];
            const d = (tgt ? tgt.x : 180) - s.ship.x;
            s.ship.x += Math.max(-3.5, Math.min(3.5, d));
            s.ship.y = 400;
            const chips = s.fallingChips();
            for (const c of chips) c.setVisible(false);
            s.advance(dt);
            air += ar;
            ground += gr;
            shots += s.enemyShots.length;
            most = Math.max(most, vis.length);
            if (!vis.length) {
              empty++;
              run++;
              long = Math.max(long, run);
            } else run = 0;
          }
          const n = secs * 60;
          return {
            air: air / n,
            ground: ground / n,
            shots: shots / n,
            empty: empty / n,
            most,
            long: long / 60,
            hits: s.stats.hitsTaken - h0,
            struck,
            kills: Object.fromEntries(
              Object.entries(s.stats.killsByClass).map(([kind, count]) => [kind, count - (k0[kind] ?? 0)]),
            ),
            n,
          };
        },
        [secs, lo],
      );
      await page.close();
      if (errors.length) {
        console.log("page error in", enc, errors[0]);
        process.exitCode = 1;
      }
      return [enc, o];
    }),
  );
  const T = row.reduce((a, [, o]) => a + o.n, 0),
    W = (k) => row.reduce((a, [, o]) => a + o[k] * o.n, 0) / T;
  const mean = W("air") + W("ground");
  if (mean < floors[lo]) process.exitCode = 1;
  console.log(
    `weapons ${lo} | ` +
      row
        .map(
          ([e, o]) =>
            `${e} ${(o.air + o.ground).toFixed(2)} (gnd ${o.ground.toFixed(2)}) most ${o.most} shots ${o.shots.toFixed(1)} hits ${o.hits} empty ${o.long.toFixed(1)}s`,
        )
        .join(" | ") +
      ` || ROUTE ${mean.toFixed(2)}, floor ${floors[lo]}${mean < floors[lo] ? ": BELOW IT" : ""} (gnd ${W("ground").toFixed(2)}, shots ${W("shots").toFixed(2)})`,
  );
  const kills = {};
  for (const [, o] of row)
    for (const [kind, count] of Object.entries(o.kills)) kills[kind] = (kills[kind] ?? 0) + count;
  const struck = {};
  for (const [, o] of row)
    for (const [source, count] of Object.entries(o.struck)) struck[source] = (struck[source] ?? 0) + count;
  console.log(
    `  struck by: ${
      Object.entries(struck)
        .map(([source, count]) => `${source} ${count}`)
        .join(", ") || "nothing"
    }`,
  );
  const flying = flyingKinds.reduce((sum, kind) => sum + (kills[kind] ?? 0), 0);
  const share = (kills.scout ?? 0) / Math.max(1, flying);
  const short = Object.entries(fewest).filter(([kind, count]) => (kills[kind] ?? 0) < count * reach[lo]);
  if (share > mostScoutShare || short.length) process.exitCode = 1;
  console.log(
    `  kills: ${Object.entries(kills)
      .sort((a, b) => b[1] - a[1])
      .map(([kind, count]) => `${kind} ${count}`)
      .join(", ")}`,
  );
  console.log(
    `  scouts are ${Math.round(share * 100)}% of ${flying} flying kills, at most ${mostScoutShare * 100}%${share > mostScoutShare ? ": TOO MANY" : ""}` +
      (short.length
        ? `; TOO FEW: ${short.map(([kind, count]) => `${kind} under ${Math.ceil(count * reach[lo])}`).join(", ")}`
        : ""),
  );
}
await browser.close();
await server.close();
