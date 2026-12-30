import Phaser from "phaser";
import { cruiseBox, paintCruise } from "./cruise-art";
import { cruiseHull } from "./cruise-missile";
import { droneBox, droneTraces, fighterBox, fighterTraces } from "./fighter-shape";
import {
  hullBox,
  hullDesign,
  paintHull,
  textureFrame,
  superWardenStages,
  wardenStages,
  scoutSkins,
  type HullKind,
} from "./hull-art";

type Trace = number[];

/** Texture pixels to each playfield pixel; `beam` shrinks them back. */
const density = 3;

// Paths describe the beam while lit. Starting a new path blanks the connecting move.
function traceTexture(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  color: string,
  intensity: number,
  traces: Trace[],
  accent?: { color: string; paths: Trace[] },
) {
  // A continued run restarts the scene, and the textures outlive it.
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, w * density, h * density);
  if (!texture) return;
  const ctx = texture.context;
  ctx.scale(density, density);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = color;
  ctx.globalCompositeOperation = "lighter";
  for (const path of traces.concat(accent?.paths ?? [])) {
    const phosphor = accent?.paths.includes(path) ? accent.color : color;
    ctx.strokeStyle = phosphor;
    ctx.beginPath();
    ctx.moveTo(path[0], path[1]);
    for (let i = 2; i < path.length; i += 2) ctx.lineTo(path[i], path[i + 1]);
    // Bake the soft phosphor footprint once. Brighter traces get a wider halo.
    ctx.globalAlpha = intensity * 0.28;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = phosphor;
    ctx.shadowBlur = 2.6 * density * intensity;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = intensity;
    ctx.lineWidth = 0.95;
    ctx.stroke();
  }
  texture.refresh();
}

// Each hull is painted with this many texture pixels across its width: four times its widest
// default drawn size, so it stays sharp at the largest render scale. The line weight is set for
// the default drawn width, in playfield pixels.
const hullTextures: { kind: HullKind; pixels: number; drawnWidth: number; flash: boolean }[] = [
  { kind: "scout", pixels: 160, drawnWidth: 24, flash: false },
  { kind: "raider", pixels: 320, drawnWidth: 60, flash: true },
  { kind: "carrier", pixels: 256, drawnWidth: 48, flash: true },
  { kind: "frigate", pixels: 320, drawnWidth: 72, flash: true },
  { kind: "warden", pixels: 768, drawnWidth: 120, flash: true },
  // Three times its width, not four: it is the largest by far, and eight of these are kept.
  { kind: "superWarden", pixels: 900, drawnWidth: 300, flash: true },
];
/** Thinnest edge, in playfield pixels, matching the newer airframes. */
const minimumEdge = 0.65;

/** Texture keys of the filled hulls; they draw normally, not as additive light. */
export const hullKeys = new Set<string>();

function hullTexture(
  scene: Phaser.Scene,
  key: string,
  kind: HullKind,
  stage: number,
  flash: boolean,
  size: (typeof hullTextures)[number],
) {
  if (scene.textures.exists(key)) return;
  const design = hullDesign(kind, stage);
  const hull = hullBox(design);
  const frame = textureFrame(design);
  const unitsWide = hull.right - hull.left;
  const unit = size.pixels / unitsWide;
  const texture = scene.textures.createCanvas(
    key,
    Math.ceil(frame.halfWidth * 2 * unit),
    Math.ceil(frame.halfHeight * 2 * unit),
  );
  if (!texture) return;
  paintHull(texture.context, design, unit, flash, (minimumEdge * unitsWide) / size.drawnWidth);
  texture.refresh();
  hullKeys.add(key);
}

function prepareHulls(scene: Phaser.Scene) {
  for (const size of hullTextures) {
    const keys =
      size.kind === "warden"
        ? wardenStages
        : size.kind === "superWarden"
          ? superWardenStages
          : size.kind === "scout"
            ? scoutSkins
            : [size.kind];
    keys.forEach((key, stage) => {
      hullTexture(scene, key, size.kind, stage, false, size);
      if (size.flash) hullTexture(scene, key + "-flash", size.kind, stage, true, size);
    });
  }
}

function cruiseTexture(scene: Phaser.Scene, key: string, flash: boolean) {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, cruiseBox.w * density, cruiseBox.h * density);
  if (!texture) return;
  texture.context.scale(density, density);
  paintCruise(texture.context, flash);
  texture.refresh();
  hullKeys.add(key);
}

export function prepareTraces(scene: Phaser.Scene) {
  prepareHulls(scene);
  traceTexture(scene, "fighter", fighterBox.w, fighterBox.h, "#62fff4", 1, fighterTraces);
  // Nose cone and body, a band behind the nose, and two swept tail fins. The exhaust is drawn live.
  const missileTraces = [
    [6, 2, 8, 7, 8, 18, 4, 18, 4, 7, 6, 2],
    [4, 9, 8, 9],
    [4, 14, 1, 20, 4, 18],
    [8, 14, 11, 20, 8, 18],
  ];
  traceTexture(scene, "enemy-missile", 12, 24, "#ff648a", 1, missileTraces);
  cruiseTexture(scene, cruiseHull, false);
  // A cruise missile that survives a hit shows this for a moment.
  cruiseTexture(scene, cruiseHull + "-flash", true);
  traceTexture(scene, "chip-cannon", 20, 20, "#92ff60", 1, [
    [5, 4, 15, 4, 15, 16, 5, 16, 5, 4],
    [2, 7, 5, 7],
    [15, 7, 18, 7],
    [2, 13, 5, 13],
    [15, 13, 18, 13],
  ]);
  traceTexture(scene, "chip-missile", 20, 20, "#62dfff", 1, [[10, 2, 17, 16, 10, 12, 3, 16, 10, 2]]);
  traceTexture(scene, "chip-double", 20, 20, "#c499ff", 1, [
    [3, 10, 8, 4, 13, 10, 8, 16, 3, 10],
    [10, 10, 14, 5, 18, 10, 14, 15, 10, 10],
  ]);
  traceTexture(scene, "chip-bomb", 20, 20, "#f4f7ff", 1, [
    [10, 2, 10, 18],
    [2, 10, 18, 10],
    [6, 6, 14, 14],
    [14, 6, 6, 14],
  ]);
  traceTexture(scene, "double", droneBox.w, droneBox.h, "#c499ff", 0.85, droneTraces);
  traceTexture(scene, "wing-pod", 10, 16, "#62fff4", 0.9, [[5, 2, 8, 7, 7, 13, 3, 13, 2, 7, 5, 2]]);
  traceTexture(scene, "missile", 10, 16, "#ffffff", 1, [[5, 2, 7, 11, 5, 9, 3, 11, 5, 2]]);
  traceTexture(scene, "bolt", 12, 20, "#fff458", 1, [[6, 5, 6, 15]]);
  traceTexture(scene, "incoming", 18, 18, "#ff50ff", 1, [
    [9, 4, 14, 9, 9, 14, 4, 9, 9, 4],
    [9, 8, 9, 10],
  ]);
  traceTexture(scene, "burst", 32, 32, "#ffe970", 1, [
    [16, 5, 16, 10],
    [25, 8, 21, 12],
    [27, 20, 22, 18],
    [19, 27, 18, 22],
    [7, 24, 11, 20],
    [5, 11, 10, 13],
  ]);
  // Taper the spacing at the folds. Endpoints match one tile below.
  const folds: Trace[] = [];
  for (let rib = 0; rib < 6; rib++) {
    const x = 5 + rib * 12;
    folds.push([x, 0, 46 + rib * 6, 54, 18 + rib * 15, 103, x - 16, 151, x, 192]);
    folds.push([360 - x, 0, 376 - x, 41, 342 - rib * 15, 89, 314 - rib * 6, 138, 360 - x, 192]);
  }
  traceTexture(scene, "folds", 360, 192, "#8269ce", 0.32, folds);
  // Offset two broken traces to suggest momentary phosphor misconvergence.
  const fringe = [
    [4, 12, 7, 6, 13, 4],
    [20, 7, 23, 13, 20, 19],
    [15, 23, 9, 21],
  ];
  traceTexture(scene, "fringe-red", 28, 28, "#ff703d", 0.75, fringe);
  traceTexture(scene, "fringe-blue", 28, 28, "#689eff", 0.75, fringe);
  traceTexture(scene, "shard", 14, 10, "#ffae50", 0.9, [[2, 7, 7, 3, 11, 4]]);
  // Sparse projecting shelves pass closest to the viewer along the outer banks.
  traceTexture(scene, "ledges", 360, 192, "#7293f0", 0.63, [
    [0, 26, 26, 38, 49, 65, 22, 57, 0, 38],
    [0, 38, 22, 66, 49, 73, 49, 65],
    [22, 57, 22, 66],
    [360, 112, 335, 120, 319, 143, 344, 136, 360, 124],
    [319, 143, 319, 150, 344, 143, 360, 130],
    [344, 136, 344, 143],
  ]);
  // Broken rails leave dark space between the two banks and behind incoming fire.
  traceTexture(scene, "bridge", 360, 20, "#638aca", 0.38, [
    [40, 5, 75, 5, 90, 14, 108, 5, 143, 5],
    [40, 14, 75, 14, 90, 5, 108, 14, 143, 14],
    [157, 5, 174, 5],
    [186, 5, 203, 5],
    [157, 14, 174, 14],
    [186, 14, 203, 14],
    [217, 5, 252, 5, 270, 14, 285, 5, 317, 5],
    [217, 14, 252, 14, 270, 5, 285, 14, 317, 14],
  ]);
  // One repeating strip of faceted canyon walls. Endpoints match at the seam.
  traceTexture(scene, "canyon", 360, 128, "#5674ff", 0.55, [
    [10, 0, 26, 30, 17, 58, 38, 91, 10, 128],
    [39, 0, 50, 22, 36, 56, 56, 94, 39, 128],
    [10, 0, 50, 22, 26, 30, 36, 56, 17, 58, 56, 94, 38, 91, 39, 128],
    [350, 0, 336, 25, 347, 66, 323, 103, 350, 128],
    [321, 0, 301, 32, 320, 68, 310, 95, 321, 128],
    [350, 0, 301, 32, 336, 25, 320, 68, 347, 66, 310, 95, 323, 103, 321, 128],
    [82, 42, 76, 51, 90, 48, 82, 42],
    [263, 105, 269, 96, 279, 102, 263, 105],
  ]);
}

export function beam(scene: Phaser.Scene, x: number, y: number, key: string) {
  return scene.add
    .image(x, y, key)
    .setScale(1 / density)
    .setBlendMode(hullKeys.has(key) ? Phaser.BlendModes.NORMAL : Phaser.BlendModes.ADD);
}
