import Phaser from "phaser";

import { districtStarts } from "./meridian";
import {
  convexHull,
  depthBelow,
  depthSpeed,
  drawBlock,
  drawDepths,
  drawHaze,
  streetView,
  hazeAbove,
  hazeSpeed,
  mixColor,
  moverPositions,
  movers,
  type Layer,
  type CityStyle,
  type Ground,
  type ScenerySketch,
} from "./scenery";
import { hidesLaunch } from "./patrol-hangar";
import { valleyCamera } from "./valley-camera";

const crossings = districtStarts.slice(1);

/** The district a block belongs to, with its colour blended across a border and how far into the crossing it is. */
function districtAt(time: number) {
  const district = districtStarts[crossings.filter((crossing) => time >= crossing.time).length];
  const border = crossings.findIndex((crossing) => Math.abs(time - crossing.time) < 5.5);
  if (border < 0) return { district, facade: district.color, passage: 0 };
  const fraction = (time - crossings[border].time + 5.5) / 11;
  return {
    district,
    facade: mixColor(districtStarts[border].color, crossings[border].color, fraction),
    passage: Math.sin(Math.PI * fraction) ** 2,
  };
}

/** Overhead scenery passes over the fighter; enemy fire is drawn above it (src/main.ts), so nothing deadly is ever hidden. */
export const overheadDepth = 0.25;

// World y grows toward the viewer. Pitch the camera slightly toward the next block.
export class City {
  private ink: Phaser.GameObjects.Graphics;
  private deep: Phaser.GameObjects.Graphics;
  private solid: Phaser.GameObjects.Graphics;
  private towers: Phaser.GameObjects.Graphics;
  private spans: Phaser.GameObjects.Graphics;
  private originTime?: number;
  private distance = 0;

  constructor(
    scene: Phaser.Scene,
    private style: CityStyle = "traced",
  ) {
    this.spans = scene.add.graphics().setDepth(overheadDepth);
    // Filled scenery draws with normal blending so its dark volumes cover what lies behind them.
    this.deep = scene.add.graphics().setDepth(-4.5);
    this.solid = scene.add.graphics().setDepth(-4);
    // Tall edge pieces pass over the street scenery but stay under the valley's obstacles and every ship.
    this.towers = scene.add.graphics().setDepth(-1.4);
    this.ink = scene.add.graphics().setDepth(-4).setBlendMode(Phaser.BlendModes.ADD);
  }

  /** `overhead` dims the overhead scenery: 1 shows it, 0 hides it. `hangar` is the age of a Warden's hangar on screen, if any. */
  draw(
    seconds: number,
    shipX: number,
    routeTime: number,
    descent: number,
    camera: ReturnType<typeof valleyCamera>,
    overhead = 1,
    hangar?: number,
  ) {
    this.originTime ??= routeTime;
    this.distance += seconds * 62;
    const cameraDistance = this.distance + camera.travel;
    const block = Math.floor(cameraDistance / 96);
    const scroll = cameraDistance % 96;
    this.spans.clear().setAlpha((1 - descent) * overhead);
    const g = this.ink.clear();
    const project = (x: number, y: number, height: number) => {
      const [highX, highY] = streetView(x, y, height, shipX);
      if (!descent && !camera.dive) return [highX, highY];
      const low = camera.project(x, y, height);
      const blend = Math.min(1, descent * 2 + camera.dive);
      return [highX + (low.x - highX) * blend, highY + (low.y - highY) * blend];
    };
    const path = (points: number[][], pen = g) => {
      pen.beginPath();
      pen.moveTo(points[0][0], points[0][1]);
      for (const [x, y] of points.slice(1)) pen.lineTo(x, y);
      pen.strokePath();
    };
    const solid = this.solid.clear();
    this.deep.clear();
    // The tall pieces would fill the screen as the camera dives into the valley, so they fade out for it.
    this.towers.clear().setAlpha(1 - camera.dive);
    let blockY = 0;
    const volumes = this.style === "volumes";
    const sketch = volumes ? this.sketch(solid, (x, v, h) => project(x, blockY + v, h)) : undefined;
    const firstRow = camera.dive > 0 ? -10 : -5;
    // A layer above or below the street, projected at its own height and moving at its own pace. A block
    // there keeps the district it would have on the street when it first comes into view.
    const flightSeconds = this.distance / 62;
    const layerBlock = (layerDistance: number, row: number, speed: number) => {
      const id = Math.floor(layerDistance / 96) - row;
      const { district, facade } = districtAt(this.originTime! + (id * 96) / (62 * speed));
      const avenue = 28 * Math.sin(id * 0.42);
      const next = 28 * Math.sin((id - 1) * 0.42);
      return { id, district: district.id, accent: facade, avenue, next, phase: flightSeconds };
    };
    const layer = (
      draw: typeof drawDepths,
      pen: Phaser.GameObjects.Graphics,
      lift: number,
      speed: number,
      fromRow = firstRow,
    ) => {
      const layerSketch = this.sketch(pen, (x, v, h) => project(x, blockY + v, h + lift));
      const layerDistance = cameraDistance * speed;
      for (let row = fromRow; row <= 3; row++) {
        blockY = row * 96 + (layerDistance % 96);
        draw(layerSketch, layerBlock(layerDistance, row, speed));
      }
    };
    // Boats, trains, traffic and pulses travel on top of their layer's ground, each in the block it is passing.
    const travellers = (
      name: Layer,
      pen: Phaser.GameObjects.Graphics,
      lift: number,
      speed: number,
      fromRow = firstRow,
    ) => {
      const layerSketch = this.sketch(pen, (x, v, h) => project(x, blockY + v, h + lift));
      const layerDistance = cameraDistance * speed;
      const scrolled = layerDistance % 96;
      for (const mover of movers) {
        if (mover.layer !== name) continue;
        for (const { y, index } of moverPositions(
          layerDistance,
          mover.speed * flightSeconds,
          mover.period,
          fromRow * 96,
          4 * 96,
        )) {
          const row = Math.floor((y - scrolled) / 96);
          const block = layerBlock(layerDistance, row, speed);
          if (block.district !== mover.district) continue;
          blockY = row * 96 + scrolled;
          mover.draw(layerSketch, block, y - blockY, index);
        }
      }
    };
    // The deep layer sits lower, so it needs two more rows to reach the top of the screen.
    if (volumes) {
      layer(drawDepths, this.deep, -depthBelow, depthSpeed, firstRow - 2);
      travellers("deep", this.deep, -depthBelow, depthSpeed, firstRow - 2);
    }
    for (let row = firstRow; row <= 3; row++) {
      const y = row * 96 + scroll;
      const id = block - row;
      // A block keeps its architecture from first sight to the bottom edge.
      const { district, facade, passage } = districtAt(this.originTime + (id * 96) / 62);
      const avenue = 28 * Math.sin(id * 0.42);
      const next = 28 * Math.sin((id - 1) * 0.42);
      if (sketch) {
        blockY = y;
        const openSky = hangar !== undefined && hidesLaunch(y, hangar);
        drawBlock(sketch, {
          id,
          district: district.id,
          accent: facade,
          avenue,
          next,
          phase: this.distance / 62,
          openSky,
        });
        continue;
      }
      // Landmarks occupy alternating blocks. Project every vertex with the streets
      // so a passing roof or crane stays anchored as the pilot banks.
      let intensity = 1;
      const stroke = (color: number, vertices: number[][], glow = false, overhead = false) => {
        const screen = vertices.map(([x, offset, h]) => project(x, y + offset, h));
        const pen = overhead ? this.spans : g;
        if (overhead) {
          // A narrow opaque girder interrupts the fighter trace at the crossing.
          pen.lineStyle(3.5, 0x080c19, 0.96 * intensity);
          path(screen, pen);
        }
        if (glow) {
          pen.lineStyle(3, color, 0.16 * intensity);
          path(screen, pen);
        }
        pen.lineStyle(1, color, 0.86 * intensity);
        path(screen, pen);
      };
      if (passage > 0) {
        intensity = passage;
        for (const bank of [-1, 1]) {
          for (const offset of [80, 88]) {
            stroke(
              facade,
              [
                [avenue + bank * offset, 0, 6],
                [next + bank * offset, 96, 6],
              ],
              true,
            );
          }
          stroke(facade, [
            [avenue + bank * 109, 0, 0],
            [avenue + bank * 109, 0, 31],
            [avenue + bank * 84, 0, 6],
          ]);
        }
        intensity = 1 - passage * 0.94;
      }
      const phase = this.distance / 62 + id * 1.7;
      const side = id & 2 ? -1 : 1;
      if (id % 2 === 0 && district.id === "port") {
        // Quayside gantry, suspended container and a pointed ferry hull.
        const crane = (points: number[][]) => points.map(([x, v, h]) => [x * side, v, h]);
        stroke(
          0xf078e1,
          crane([
            [108, 18, 0],
            [108, 18, 70],
            [44, 18, 70],
            [108, 18, 51],
          ]),
          true,
        );
        const trolley = 71 + 22 * Math.sin(phase * 0.73);
        const hook = 37 + 9 * Math.cos(phase);
        stroke(
          0xf078e1,
          crane([
            [trolley, 18, 70],
            [trolley, 18, hook + 6],
            [trolley - 12, 18, hook],
            [trolley + 12, 18, hook],
            [trolley + 12, 18, hook - 10],
            [trolley - 12, 18, hook - 10],
            [trolley - 12, 18, hook],
          ]),
        );
        stroke(
          0xa075bc,
          crane([
            [-93, 30, 8],
            [-80, 30, 8],
            [-80, 58, 8],
            [-93, 58, 8],
            [-93, 30, 8],
          ]),
        );
        stroke(
          0x48c7d5,
          crane([
            [-87, 4, 2],
            [-74, 24, 2],
            [-74, 75, 2],
            [-95, 75, 2],
            [-99, 24, 2],
            [-87, 4, 2],
          ]),
          true,
        );
      } else if (district.id === "yard") {
        const travel = 0.5 + 0.39 * Math.sin(phase * 0.8);
        const cart = (t: number, offset: number) => [side * 96 * (1 - 2 * t) + offset, 96 * t, 9];
        stroke(0xebbd81, [
          cart(travel - 0.05, -4),
          cart(travel + 0.05, -4),
          cart(travel + 0.05, 4),
          cart(travel - 0.05, 4),
          cart(travel - 0.05, -4),
        ]);
        for (const sign of [-1, 1]) {
          for (const offset of [-4, 4])
            stroke(0xe7ac6e, [
              [sign * 96 + offset, 0, 5],
              [-sign * 96 + offset, 96, 5],
            ]);
          for (const t of [0.15, 0.35, 0.65, 0.85]) {
            const x = sign * 96 * (1 - 2 * t);
            stroke(0x95816d, [
              [x - 8, t * 96 - 2, 4],
              [x + 8, t * 96 + 2, 4],
            ]);
          }
        }
      } else if (id % 2 === 0 && district.id === "reactor") {
        for (const radius of [41, 55, 76]) {
          const ring = Array.from({ length: 25 }, (_, k) => {
            const a = (k * Math.PI) / 12;
            return [avenue + radius * Math.cos(a), 48 + radius * 0.78 * Math.sin(a), 12];
          });
          stroke(0x42cfee, ring, radius === 55);
        }
        for (let spoke = 0; spoke < 8; spoke++) {
          const angle = (spoke * Math.PI) / 4 + side * phase * 0.48;
          stroke(
            0x4286ac,
            [55, 76].map((r) => [avenue + r * Math.cos(angle), 48 + r * 0.78 * Math.sin(angle), 12]),
          );
        }
        for (const x of [-74, 74])
          stroke(0xb56ae4, [
            [x, 0, 0],
            [x, 27, 12],
            [x * 0.7, 41, 12],
          ]);
      } else if (id % 2 === 0 && district.id === "crown") {
        for (const x of [-104, 104]) {
          stroke(
            0x62bbf3,
            [
              [x, 16, 0],
              [x, 16, 65],
            ],
            true,
          );
          stroke(
            0x62bbf3,
            [
              [x, 16, 65],
              [x * 0.73, 16, 86],
              [0, 16, 86],
            ],
            true,
            true,
          );
          stroke(0x5789be, [
            [x, 16, 8],
            [x * 0.89, 16, 32],
            [x, 16, 58],
          ]);
          stroke(
            0x5789be,
            [
              [x, 16, 58],
              [x * 0.73, 16, 74],
              [x * 0.52, 16, 86],
              [x * 0.3, 16, 74],
              [0, 16, 86],
            ],
            false,
            true,
          );
          stroke(0x7296d3, [
            [x * 0.89, 16, 0],
            [x * 0.89, 16, 59],
          ]);
          stroke(
            0x7296d3,
            [
              [x * 0.89, 16, 59],
              [x * 0.72, 16, 74],
              [0, 16, 74],
            ],
            false,
            true,
          );
        }
        stroke(
          0xffb459,
          [
            [-20, 16, 87],
            [-25, 16, 107],
            [-9, 16, 96],
            [0, 16, 116],
            [9, 16, 96],
            [25, 16, 107],
            [20, 16, 87],
            [-20, 16, 87],
          ],
          true,
          true,
        );
      }
      intensity = 1;
      // Pairs walk along the outer pavement. Their arms and legs alternate
      // against the scrolling ground, with a separate gait for each walker.
      if (id % 3 !== 0) {
        for (const step of [0, 1]) {
          const walk = phase * 0.43 + step * 0.17;
          const v = 46 + 32 * Math.sin(walk);
          const x = avenue + ((next - avenue) * v) / 96 + side * (99 + step * 7);
          const stride = 2.5 * Math.sin(phase * 6 + step * 2);
          const direction = Math.tanh(5 * Math.cos(walk));
          const person = 0xc0ae9c;
          stroke(person, [
            [x - 1, v, 7],
            [x, v - 1, 10],
            [x + 1, v, 7],
            [x, v, 5],
            [x, v + direction, 3],
          ]);
          stroke(person, [
            [x - 2, v + stride, 0],
            [x, v, 4],
            [x + 2, v - stride, 0],
          ]);
          stroke(person, [
            [x - 2, v - stride, 5],
            [x, v, 6],
            [x + 2, v + stride, 5],
          ]);
        }
      }
      for (const side of [-1, 1]) {
        g.lineStyle(1, 0x52648b, 0.42);
        path([project(avenue + side * 31, y, 0), project(next + side * 31, y + 96, 0)]);
        path([project(avenue + side * 31, y, 0), project(side * 320, y, 0)]);
        for (let lot = 1; lot < 3; lot++) {
          const seed = Math.imul(id + 1009, 2654435761) ^ Math.imul(lot + 4 * side, 1597334677);
          const x = avenue + side * ((district.id === "valley" ? 82 : 49) + lot * 72);
          const w = side * (38 + ((seed >>> 12) % 24));
          const d = 43 + ((seed >>> 6) % 27);
          const h = (district.id === "valley" ? 28 : 12) + ((seed >>> 16) % 47);
          const roof = (u: number, v: number) => project(x + u * w, y + 11 + v * d, h);
          g.lineStyle(1, facade, lot === 1 ? 0.52 : 0.29);
          path([roof(0, 0), roof(0.8, 0), roof(1, 0.18), roof(1, 1), roof(0, 1), roof(0, 0)]);
          const nearBase = [project(x, y + 11 + d, 0), project(x + w, y + 11 + d, 0)];
          if (camera.dive > 0) {
            const sideBase = project(x, y + 11, 0);
            g.fillStyle(facade, 0.14 * camera.dive).fillPoints(
              [roof(0, 0), roof(0, 1), nearBase[0], sideBase].map(([x, y]) => ({ x, y })),
              true,
            );
            g.fillStyle(facade, 0.08 * camera.dive).fillPoints(
              [roof(0, 1), roof(1, 1), nearBase[1], nearBase[0]].map(([x, y]) => ({ x, y })),
              true,
            );
            path([roof(0, 0), sideBase, nearBase[0]]);
          }
          for (const u of [0, 1]) path([roof(u, 1), nearBase[u]]);
          path(nearBase);
          g.lineStyle(1, seed & 2 ? 0xb16c9e : 0x558f9e, 0.55);
          if (seed & 1) {
            path([roof(0.18, 0.24), roof(0.69, 0.24), roof(0.69, 0.65), roof(0.18, 0.65), roof(0.18, 0.24)]);
            path([roof(0.28, 0.36), roof(0.58, 0.36), roof(0.36, 0.53), roof(0.57, 0.53)]);
          } else {
            for (const v of [0.28, 0.44, 0.6]) path([roof(0.24, v), roof(0.61, v)]);
          }
        }
      }
    }
    if (volumes) {
      travellers("street", solid, 0, 1);
      layer(drawHaze, this.towers, hazeAbove, hazeSpeed);
      return;
    }
    // Separate world distances let cars travel across block boundaries.
    for (const direction of [-1, 1]) {
      const distance = this.distance * (1 + direction * 0.58) + direction * 69 + camera.travel;
      const trafficBlock = Math.floor(distance / 240);
      for (let row = -3; row <= 2; row++) {
        const y = row * 240 + distance - trafficBlock * 240;
        const road = (cameraDistance - y) / 96;
        const cell = Math.ceil(road);
        const along = cell - road;
        const start = 28 * Math.sin(cell * 0.42);
        const end = 28 * Math.sin((cell - 1) * 0.42);
        const x = start + (end - start) * along + direction * 19;
        const truck = (trafficBlock - row) % 3 === 0;
        const rear = truck ? -17 : -10;
        const corner = (u: number, v: number, h = 2) => project(x + u, y + direction * v, h);
        g.lineStyle(1, truck ? 0x91a8bd : 0x79b5b0, 0.72);
        path([
          corner(-4, rear),
          corner(4, rear),
          corner(4, 6),
          corner(2, 9),
          corner(-3, 9),
          corner(-4, 6),
          corner(-4, rear),
        ]);
        path([corner(-3, 2, 5), corner(3, 2, 5), corner(2, 5, 4), corner(-2, 5, 4), corner(-3, 2, 5)]);
        g.lineStyle(1, 0xe1cf99, 0.85);
        for (const lamp of [-3, 2]) path([corner(lamp, 7), corner(lamp + 1, 7)]);
      }
    }
  }

  /** Paints scenery shapes with `project`, which maps world x, block depth v and height to the screen. */
  private sketch(
    solid: Phaser.GameObjects.Graphics,
    project: (x: number, v: number, h: number) => number[],
  ): ScenerySketch {
    const screen = (points: number[][]) => points.map(([x, y]) => ({ x, y }));
    const outline = (pen: Phaser.GameObjects.Graphics, points: number[][], color: number, alpha: number) => {
      pen.lineStyle(1, color, alpha).strokePoints(screen(points), true, true);
    };
    const center = (foot: Ground[]) =>
      [0, 1].map((axis) => foot.reduce((sum, point) => sum + point[axis], 0) / foot.length);
    return {
      ground: (points, fill, alpha, edge, edgeAlpha = 0) => {
        const shape = points.map(([x, v]) => project(x, v, 0));
        if (alpha > 0) solid.fillStyle(fill, alpha).fillPoints(screen(shape), true);
        if (edge !== undefined && edgeAlpha > 0) outline(solid, shape, edge, edgeAlpha);
      },
      prism: (foot, height, tone, topScale = 1) => {
        const [cx, cv] = center(foot);
        const base = foot.map(([x, v]) => project(x, v, 0));
        const top = foot.map(([x, v]) => project(cx + (x - cx) * topScale, cv + (v - cv) * topScale, height));
        solid.fillStyle(tone.wall, 1).fillPoints(screen(convexHull(base.concat(top))), true);
        solid.fillStyle(tone.roof, 1).fillPoints(screen(top), true);
        outline(solid, top, tone.edge, tone.edgeAlpha);
      },
      segments: (pairs, height, color, alpha, width = 1) => {
        solid.lineStyle(width, color, alpha).beginPath();
        for (const [from, to] of pairs) {
          const a = project(from[0], from[1], height);
          const b = project(to[0], to[1], height);
          solid.moveTo(a[0], a[1]).lineTo(b[0], b[1]);
        }
        solid.strokePath();
      },
      overhead: (points, height, fill, edge, edgeAlpha) => {
        const shape = points.map(([x, v]) => project(x, v, height));
        this.spans.fillStyle(fill, 0.96).fillPoints(screen(shape), true);
        outline(this.spans, shape, edge, edgeAlpha);
      },
      tower: (foot, height, tone, topScale = 1, lamp) => {
        const [cx, cv] = center(foot);
        const base = foot.map(([x, v]) => project(x, v, 0));
        const top = foot.map(([x, v]) => project(cx + (x - cx) * topScale, cv + (v - cv) * topScale, height));
        const pen = this.towers;
        pen.fillStyle(tone.wall, 1).fillPoints(screen(convexHull(base.concat(top))), true);
        pen.fillStyle(tone.roof, 1).fillPoints(screen(top), true);
        outline(pen, top, tone.edge, tone.edgeAlpha);
        if (lamp !== undefined) {
          const [x, y] = project(cx, cv, height + 2);
          pen.fillStyle(lamp, 0.85).fillCircle(x, y, 1.6);
        }
      },
    };
  }
}
