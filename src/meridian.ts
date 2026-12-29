import type { CurtainShape } from "./curtain-shapes";

export const passSeconds = 10;

type Pass = [bend: number, depth: number, gate: number];

type District = {
  name: string;
  color: number;
  passes: Pass[];
  curtainBeats: readonly number[];
  /** The shapes of its curtains, used in turn from its first curtain to its last (issue #204). */
  curtainShapes: readonly CurtainShape[];
  scoutArcs: number;
};

export const districts = {
  port: {
    name: "Neon Port",
    color: 0xd169bf,
    curtainBeats: [],
    curtainShapes: [],
    scoutArcs: 1,
    passes: [
      [1, 0, -1],
      [1.4, -28, -1],
      [-1.1, -12, -1],
      [1.2, -22, -1],
      [-1.3, -6, -1],
      [1.5, -24, -1],
      [-1.2, -18, -1],
      [1.4, -30, -1],
      [-1.1, -20, -1],
      [1.3, -14, -1],
      [-1.4, -26, -1],
      [1.2, -10, -1],
    ],
  },
  yard: {
    name: "Switchyard",
    color: 0xc89a58,
    curtainBeats: [4],
    curtainShapes: ["row", "wedge"],
    scoutArcs: 1,
    passes: [
      [-1.2, -8, 2],
      [1.7, -42, 5],
      [-1.7, -28, 3],
      [1.3, -22, 0],
      [-1.4, -36, 6],
      [1.6, -12, 1],
      [-1.2, -26, 4],
      [1.5, -32, 7],
    ],
  },
  valley: {
    name: "Lower Valley",
    color: 0x9d8fe8,
    curtainBeats: [],
    curtainShapes: [],
    scoutArcs: 1,
    passes: [
      [1.2, -44, -1],
      [-1.1, -60, -1],
      [1.4, -50, -1],
      [-1.5, -56, -1],
      [1.1, -66, -1],
      [-1.4, -46, -1],
      [1.5, -54, -1],
      [-1.2, -42, -1],
    ],
  },
  reactor: {
    name: "Arc Reactor",
    color: 0x46b8ce,
    curtainBeats: [2, 5, 8],
    curtainShapes: ["diagonal", "stagger", "row"],
    scoutArcs: 2,
    passes: [
      [1.2, -32, 1],
      [-1.5, -16, 4],
      [1.8, -44, 6],
      [-1.3, -29, 2],
      [1.6, -34, 7],
      [-1.7, -24, 0],
      [1.4, -36, 5],
      [-1.8, -42, 3],
    ],
  },
  crown: {
    name: "Crown Gate",
    color: 0x77aaf6,
    curtainBeats: [2, 5, 8],
    curtainShapes: ["spiral", "wedge", "stagger", "diagonal"],
    scoutArcs: 2,
    passes: [
      [-1.9, -30, 3],
      [1.6, -46, 5],
      [-1.8, -40, 0],
      [1.7, -32, 6],
      [-1.7, -38, 2],
      [1.9, -48, 4],
      [-1.9, -34, 7],
      [1.6, -46, 5],
    ],
  },
} satisfies Record<string, District>;

type DistrictId = keyof typeof districts;
const districtOrder = Object.keys(districts) as DistrictId[];

export const districtStarts = districtOrder.map((id, index) => ({
  id,
  name: districts[id].name,
  time: districtOrder
    .slice(0, index)
    .reduce((time, previous) => time + districts[previous].passes.length * passSeconds, 0),
  color: districts[id].color,
}));

export const route = districtOrder.flatMap((id) => {
  const district: District = districts[id];
  const { curtainBeats, curtainShapes } = district;
  return district.passes.map(([bend, depth, gate], index) => ({
    sector: district.name,
    id,
    bend,
    depth,
    gate,
    curtainBeats,
    /** The shape of the curtain on each of those beats. */
    curtainShapes: curtainBeats.map(
      (_, beat) => curtainShapes[(index * curtainBeats.length + beat) % curtainShapes.length],
    ),
    scoutArcs: district.scoutArcs,
    patrol: (id === "yard" || id === "reactor" || id === "crown") && (index === 0 || index === 4),
  }));
});

export const routeSeconds = route.length * passSeconds;
export const valleyStart = districtStarts.find((district) => district.id === "valley")!.time;
export const valleyEnd = districtStarts.find((district) => district.id === "reactor")!.time;
export const crownStart = districtStarts.find((district) => district.id === "crown")!.time;

export function routeSection(time: number) {
  return route[Math.max(0, Math.min(route.length - 1, Math.floor(time / passSeconds)))];
}

/** Where a practice run starts from `?encounter=`: the boss, a district's first pass, or the route's start. */
export function encounterStart(encounter: string | null) {
  if (encounter === "boss") return routeSeconds;
  return districtStarts.find((district) => district.id === encounter)?.time ?? 0;
}
