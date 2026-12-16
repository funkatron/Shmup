// The valley's indestructible pylons, drawn as an energy gate: two emitter spires with live, forking arcs
// striking between them (Edward's pick from the pylon board, 2026-12-16: A4 energy gate, B2 cold white, C2 slow pulse).
// Edward then asked for "a dangerous electrical field with complex arcing". The arcs stay inside the pylon's
// collision footprint, which is unchanged.
export const pylonRules = {
  /** How far each emitter's centre sits inside the footprint's ends, in playfield pixels. */
  emitterInset: 9,
  emitterRadius: 8,
  /** World height of the gate's arcs above the street: the plane the fighter meets them on. */
  gateHeight: 54,
  /** World height of the emitter tips above the street; rooftops top out at 86. */
  emitterHeight: 110,
  /** One brighten-and-dim cycle of the whole field. */
  pulseSeconds: 1,
  /** The arc's dimmest brightness, as a share of full. */
  pulseFloor: 0.5,
  /** How long one set of arcs lasts before the gate strikes a new set. */
  flickerSeconds: 0.07,
  /** Arcs that run the whole gate, emitter to emitter. */
  mainBolts: 3,
  /** Each main arc is split in half this many times, so it has 2^n segments. */
  boltDetail: 5,
  /** How far an arc's midpoint is thrown, as a share of the footprint's half-depth; halved (times roughness) per split. */
  boltThrow: 0.9,
  boltRoughness: 0.62,
  /** Short forks that leave each main arc and die in the field. */
  forksPerBolt: 3,
  forkSegments: 4,
  forkStep: 6,
  /** Arcs stay this far inside the footprint's edges. */
  arcMargin: 1.5,
  /** Opacity of the glowing field that fills the whole footprint behind the arcs, at full pulse. */
  fieldAlpha: 0.22,
  fieldEdgeAlpha: 0.6,
  /** White with a violet shadow: nothing else in the valley is white. */
  bright: 0xf4f1ff,
  shadow: 0x8f86c9,
  fill: 0x1d1a33,
};

/** Brightness of the arc, from `pulseFloor` to 1. */
export function pylonPulse(time: number, rules = pylonRules) {
  const wave = 0.5 - 0.5 * Math.cos((2 * Math.PI * time) / rules.pulseSeconds);
  return rules.pulseFloor + (1 - rules.pulseFloor) * wave;
}

export type PylonBolt = { points: { x: number; y: number }[]; fork: boolean; strength: number };

// A small seeded generator (mulberry32), so one moment of the gate always draws the same arcs.
function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The gate's arcs at one moment: jagged main arcs from emitter to emitter, each with short forks. A new set
 * is struck every `flickerSeconds`; within one flicker the set is fixed. Every point stays inside the
 * footprint (`y` ± `halfDepth`), because the whole footprint is what hits the fighter.
 */
export function pylonBolts(
  left: number,
  right: number,
  y: number,
  halfDepth: number,
  time: number,
  gate: number,
  rules = pylonRules,
): PylonBolt[] {
  const random = seeded(Math.floor(time / rules.flickerSeconds) * 7919 + Math.round(gate * 1000) * 104729);
  const reach = halfDepth - rules.arcMargin;
  const clamp = (value: number) => Math.max(y - reach, Math.min(y + reach, value));
  const bolts: PylonBolt[] = [];
  for (let bolt = 0; bolt < rules.mainBolts; bolt++) {
    // Midpoint displacement: throw the middle of each span sideways, then do the same to each half.
    let offsets = [0, 0];
    let swing = reach * rules.boltThrow;
    for (let split = 0; split < rules.boltDetail; split++) {
      const next: number[] = [];
      for (let i = 0; i < offsets.length - 1; i++) {
        next.push(offsets[i], (offsets[i] + offsets[i + 1]) / 2 + (random() * 2 - 1) * swing);
      }
      next.push(offsets[offsets.length - 1]);
      offsets = next;
      swing *= rules.boltRoughness;
    }
    const last = offsets.length - 1;
    const points = offsets.map((offset, i) => ({
      x: left + ((right - left) * i) / last,
      y: i === 0 || i === last ? y : clamp(y + offset),
    }));
    bolts.push({ points, fork: false, strength: 0.6 + 0.4 * random() });
    for (let fork = 0; fork < rules.forksPerBolt; fork++) {
      const from = points[1 + Math.floor(random() * (last - 1))];
      const along = random() < 0.5 ? -1 : 1;
      const toward = random() < 0.5 ? -1 : 1;
      const forkPoints = [{ ...from }];
      for (let segment = 0; segment < rules.forkSegments; segment++) {
        const previous = forkPoints[forkPoints.length - 1];
        forkPoints.push({
          x: Math.max(left, Math.min(right, previous.x + along * rules.forkStep * (0.4 + random()))),
          y: clamp(previous.y + toward * rules.forkStep * (random() * 1.4 - 0.3)),
        });
      }
      bolts.push({ points: forkPoints, fork: true, strength: 0.35 + 0.45 * random() });
    }
  }
  return bolts;
}
