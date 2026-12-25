// The camera shake when a valley building falls (#26).

/** How long each fall shakes the camera, and how far it throws the picture as a share of the playfield's width. */
export const fallShakes = {
  tower: { ms: 260, reach: 0.008 },
  hangar: { ms: 180, reach: 0.005 },
} as const;

/**
 * The intensity to hand Phaser's camera shake so the picture moves `reach` of the playfield's width.
 * Phaser multiplies the intensity by the camera's width in canvas pixels and by its zoom, and the
 * canvas is the playfield times that same zoom, so the throw would otherwise grow with zoom squared:
 * a tower's fall moved the picture 3 px on a ×1 canvas and 46 px on the iPad's ×4.
 */
export const shakeIntensity = (reach: number, zoom: number) => reach / (zoom * zoom);
