import type { CurtainShape } from "./curtain-shapes";

export const passSeconds = 10;

type Pass = [bend: number, depth: number];
/** A curtain of a district: the pass it comes in, the seconds into it, its shape and the first lane of its gap. */
type Curtain = readonly [pass: number, beat: number, shape: CurtainShape, gap: number];

type District = {
  name: string;
  color: number;
  passes: Pass[];
  /**
   * Its missile curtains, few and all different (Edward, 2026-12-29: "I think we probably are relying on them
   * too much. I think we need to vary their formation more"). None on a pass with a patrol Warden, whose
   * hangar has the street: one on the pass before comes by 6 s, and one on the pass after not before 5 s.
   */
  curtains: readonly Curtain[];
  scoutArcs: number;
};

export const districts = {
  port: {
    name: "Neon Port",
    color: 0xd169bf,
    curtains: [],
    scoutArcs: 1,
    passes: [
      [1, 0],
      [1.4, -28],
      [-1.1, -12],
      [1.2, -22],
      [-1.3, -6],
      [1.5, -24],
      [-1.2, -18],
      [1.4, -30],
      [-1.1, -20],
      [1.3, -14],
      [-1.4, -26],
      [1.2, -10],
    ],
  },
  yard: {
    name: "Switchyard",
    color: 0xc89a58,
    curtains: [
      [1, 6, "wedge", 5],
      [2, 5, "spiral", 3],
      [5, 6, "diagonal", 1],
      [7, 3, "stagger", 4],
    ],
    scoutArcs: 1,
    passes: [
      [-1.2, -8],
      [1.7, -42],
      [-1.7, -28],
      [1.3, -22],
      [-1.4, -36],
      [1.6, -12],
      [-1.2, -26],
      [1.5, -32],
    ],
  },
  valley: {
    name: "Lower Valley",
    color: 0x9d8fe8,
    curtains: [],
    scoutArcs: 1,
    passes: [
      [1.2, -44],
      [-1.1, -60],
      [1.4, -50],
      [-1.5, -56],
      [1.1, -66],
      [-1.4, -46],
      [1.5, -54],
      [-1.2, -42],
    ],
  },
  reactor: {
    name: "Arc Reactor",
    color: 0x46b8ce,
    curtains: [
      [1, 6, "funnel", 4],
      [2, 5, "spiral", 6],
      [3, 4, "wedge", 2],
      [5, 6, "stagger", 0],
      [6, 5, "diagonal", 5],
      [7, 4, "row", 3],
    ],
    scoutArcs: 2,
    passes: [
      [1.2, -32],
      [-1.5, -16],
      [1.8, -44],
      [-1.3, -29],
      [1.6, -34],
      [-1.7, -24],
      [1.4, -36],
      [-1.8, -42],
    ],
  },
  crown: {
    name: "Crown Gate",
    color: 0x77aaf6,
    curtains: [
      [1, 6, "spiral", 5],
      [2, 5, "stagger", 1],
      [3, 4, "funnel", 6],
      [6, 3, "wedge", 3],
      [6, 7.5, "spiral", 1],
      [7, 2.5, "diagonal", 5],
    ],
    scoutArcs: 2,
    passes: [
      [-1.9, -30],
      [1.6, -46],
      [-1.8, -40],
      [1.7, -32],
      [-1.7, -38],
      [1.9, -48],
      [-1.9, -34],
      [1.6, -46],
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
  return district.passes.map(([bend, depth], index) => ({
    sector: district.name,
    id,
    bend,
    depth,
    scoutArcs: district.scoutArcs,
    patrol: (id === "yard" || id === "reactor" || id === "crown") && (index === 0 || index === 4),
  }));
});

/** One curtain of the route: when its first missiles launch, in route seconds, its shape and its gap's first lane. */
export type RouteCurtain = { time: number; shape: CurtainShape; gap: number };

export const routeCurtains: readonly RouteCurtain[] = districtStarts.flatMap(({ id, time }) => {
  const { curtains }: District = districts[id];
  return curtains.map(([pass, beat, shape, gap]) => ({ time: time + pass * passSeconds + beat, shape, gap }));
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
