// Builds the design tools as single-file pages in tools/dist, ready to publish in chat:
//   npm run tools
// It also builds tools/dist/workshop: one page that switches between the tools, with each tool's
// page beside it, published together as one artifact.
// Level timing reads the route's events from the game's own modules, enemy behavior bundles the
// game's art, and weapons bundles the game's missile rules, so run this again after the game changes.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { createServer } from "vite";

const commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
// Keeps inlined text from closing the page's script element early.
const inline = (text) => text.replaceAll("</", "<\\/");
const save = (folder, file, html) => {
  mkdirSync(`tools/dist/${folder}`, { recursive: true });
  writeFileSync(`tools/dist/${folder}/${file}`, html);
  console.log(`tools/dist/${folder}/${file}`);
};
const workshop = "workshop";
const write = (tool, html) => {
  save(tool, "index.html", html);
  save(workshop, `${tool}.html`, html);
};

/** Every timed thing on the route: districts and valley terrain, enemy arrivals, and events. */
async function levelEvents() {
  // The server only loads modules for Node, so skip the browser dependency scan it would abandon on close.
  const server = await createServer({
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "error",
    optimizeDeps: { noDiscovery: true },
  });
  try {
    const m = await server.ssrLoadModule("/src/meridian.ts");
    const e = await server.ssrLoadModule("/src/encounters.ts");
    const v = await server.ssrLoadModule("/src/valley.ts");
    const g = await server.ssrLoadModule("/src/ground-script.ts");
    const events = [];
    const add = (group, type, t, end, where, note) =>
      events.push({
        id: "g" + (events.length + 1),
        group,
        type,
        t: +t.toFixed(2),
        end: end === null ? null : +end.toFixed(2),
        where,
        note,
      });
    const districts = m.districtStarts.map((d, i) => ({
      id: d.id,
      name: m.districts[d.id].name,
      start: d.time,
      end: m.districtStarts[i + 1]?.time ?? m.routeSeconds,
      color: "#" + d.color.toString(16).padStart(6, "0"),
    }));
    for (const d of districts) add("terrain", d.name + " district", d.start, d.end, "", "district scenery");
    add(
      "terrain",
      "Valley descent (fly-in)",
      m.valleyStart,
      m.valleyStart + 10,
      "",
      "no combat; steering returns 1.5 s before the first roof",
    );
    add("terrain", "Valley climb-out", m.valleyEnd - 10, m.valleyEnd, "", "");
    // An obstacle enters 60 pixels above the playfield and leaves at obstacleExitY.
    const onScreen = (v.obstacleExitY + 60) / v.scrollSpeed;
    for (const o of v.valleyObstacles) {
      const where = o.x < 180 ? "left" : o.x > 180 ? "right" : "center";
      const name = o.kind[0].toUpperCase() + o.kind.slice(1);
      add("terrain", name, o.entry, o.entry + onScreen, where, o.kind === "pylon" ? "solid" : "can be shot down");
    }
    const valleyPass = m.valleyStart / m.passSeconds;
    const valleyEndPass = m.valleyEnd / m.passSeconds;
    m.route.forEach((section, pass) => {
      const start = pass * m.passSeconds;
      const roster = e.passRoster(pass);
      if (roster.scouts !== "none")
        for (const flight of e.scoutFlights[roster.scouts])
          add(
            "enemy",
            "Scout flight",
            start + flight.start,
            null,
            flight.fromRight ? "right" : "left",
            flight.count + " scouts",
          );
      if (roster.raider) add("enemy", "Raider", start, null, "", "");
      if (roster.carrier) add("enemy", "Carrier", start, null, "", "drops a chip when destroyed");
      // The frigate or the Warden patrol starts on the pass's 4-second beat.
      if (section.patrol) add("enemy", "Warden patrol", start + 4, null, "", "replaces the frigate this pass");
      else if (roster.frigate) add("enemy", "Frigate", start + 4, null, "", "");
      if (roster.strikers)
        add("enemy", "Striker squadron", start, null, "", "relaunches about every 12 s while on the roster");
      if (roster.stalkers && pass >= valleyPass) add("enemy", "Stalkers", start, null, "", "");
      if (roster.bastions && pass >= valleyPass && pass < valleyEndPass)
        add("enemy", "Roof guns", start, null, "", "on side towers in view");
    });
    for (const { time, shape } of m.routeCurtains)
      add("event", "Missile curtain", time, null, "", `${shape}, silos open 0.85 s before`);
    for (const arrival of e.reaperArrivals()) {
      const where = arrival.lane < 0 ? "left" : arrival.lane > 0 ? "right" : "center";
      add("enemy", "Reaper", arrival.time, null, where, arrival.lane === 0 ? "valley introduction" : "twin");
    }
    const groundNames = { flak: "Flak turret", tank: "Tank", sam: "SAM vehicle", gunboat: "Gunboat" };
    for (const { time, kind, x, train } of g.groundEntries) {
      const where = Math.abs(x) < 20 ? "center" : x < 0 ? "left" : "right";
      if (train === undefined) add("enemy", groundNames[kind], time, null, where, "on the ground");
      // A train's cars appear together, behind its engine.
      else if (kind === "engine") add("enemy", "Armoured train", time, null, where, "on the ground, four cars");
    }
    add("event", "Enemies break away", m.routeSeconds - 3, m.routeSeconds, "", "");
    add("enemy", "Super Warden", m.routeSeconds, null, "center", "boss");
    events.sort((a, b) => a.t - b.t);
    return { routeSeconds: m.routeSeconds, passSeconds: m.passSeconds, districts, events };
  } finally {
    await server.close();
  }
}

const timing = readFileSync("tools/level-timing/page.html", "utf8");
const level = inline(JSON.stringify(await levelEvents()));
write("level-timing", timing.replace("/*DATA*/", () => level).replaceAll("/*BUILD*/", commit));

/** Bundles a tool's script and inlines it into its page. */
async function scriptedTool(tool) {
  const bundle = await build({
    entryPoints: [`tools/${tool}/tool.ts`],
    bundle: true,
    format: "iife",
    minify: true,
    write: false,
    define: { BUILD: JSON.stringify(commit) },
    logLevel: "warning",
  });
  const page = readFileSync(`tools/${tool}/page.html`, "utf8");
  write(
    tool,
    page.replace("/*JS*/", () => inline(bundle.outputFiles[0].text)),
  );
}
await scriptedTool("enemy-behavior");
await scriptedTool("weapons");
save(workshop, "index.html", readFileSync("tools/workshop/page.html", "utf8").replaceAll("/*BUILD*/", commit));
