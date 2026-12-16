// The valley's indestructible pylons, drawn as an energy gate: two emitter spires with a live arc strung
// between them (Edward's pick from the pylon board, 2026-12-16: A4 energy gate, B2 cold white, C2 slow pulse).
// The arc fills the pylon's collision footprint, which is unchanged.
export const pylonRules = {
  /** How far each emitter's centre sits inside the footprint's ends, in playfield pixels. */
  emitterInset: 9,
  emitterRadius: 8,
  /** World height of the emitter tips above the street; rooftops top out at 86. */
  emitterHeight: 240,
  /** One brighten-and-dim cycle of the arc. */
  pulseSeconds: 1,
  /** The arc's dimmest brightness, as a share of full. */
  pulseFloor: 0.5,
  /** Width of one zigzag of the arc along the gate. */
  arcStep: 8,
  /** Half-height of the outer arcs' zigzag; they sit this far inside the footprint's edges. */
  arcSwing: 4,
  arcMargin: 3,
  /** Opacity of the glowing field that fills the whole footprint behind the arcs, at full pulse. */
  fieldAlpha: 0.22,
  fieldEdgeAlpha: 0.6,
  /** White with a violet shadow: nothing else in the valley is white. */
  bright: 0xf4f1ff,
  shadow: 0x8f86c9,
  fill: 0x1d1a33,
};

/** Brightness of the arc, from `pulseFloor` to 1. Held at full when the player asks for reduced motion. */
export function pylonPulse(time: number, reducedMotion: boolean, rules = pylonRules) {
  if (reducedMotion) return 1;
  const wave = 0.5 - 0.5 * Math.cos((2 * Math.PI * time) / rules.pulseSeconds);
  return rules.pulseFloor + (1 - rules.pulseFloor) * wave;
}

/** A zigzag from `left` to `right` centred on `y`, as `{ x, y }` points. It starts and ends on the centre line. */
export function pylonArc(left: number, right: number, y: number, swing: number, rules = pylonRules) {
  const steps = Math.max(2, Math.round((right - left) / rules.arcStep));
  return Array.from({ length: steps + 1 }, (_, step) => ({
    x: left + ((right - left) * step) / steps,
    y: step === 0 || step === steps ? y : y + (step % 2 ? -swing : swing),
  }));
}
