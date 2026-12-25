// The camera shake when a valley building falls (#26).

/**
 * How long each fall shakes the camera, and how far it throws the picture as a share of the playfield's width.
 * A tower throws it about 10 px: Edward's pick on the iPad (2026-12-25), after 3 px felt too weak. The hangar
 * keeps its old proportion to the tower, about 6 px.
 */
export const fallShakes = {
  tower: { ms: 260, reach: 0.028 },
  hangar: { ms: 180, reach: 0.0175 },
} as const;

/**
 * The intensity to hand Phaser's camera shake so the picture moves `reach` of the playfield's width.
 * Phaser multiplies the intensity by the camera's width in canvas pixels and by its zoom, and the
 * canvas is the playfield times that same zoom, so the throw would otherwise grow with zoom squared:
 * at the first reach of 0.008, a tower's fall moved the picture 3 px on a ×1 canvas and 46 px on the iPad's ×4.
 */
export const shakeIntensity = (reach: number, zoom: number) => reach / (zoom * zoom);
