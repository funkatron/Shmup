// The playfield keeps 360 × 480 game coordinates, but the canvas is drawn at a whole multiple of
// that size so lines stay sharp when CSS stretches it to fill an iPad. The main camera zooms by the
// same multiple, so speeds, hit areas and positions are unchanged.
export const playfieldWidth = 360;
export const playfieldHeight = 480;

/** Highest multiple: 1440 × 1920, about the device pixels the playfield covers on an iPad. */
export const maxRenderScale = 4;

type Display = {
  /** CSS size of the element that holds the canvas. */
  cssWidth: number;
  cssHeight: number;
  devicePixelRatio: number;
  /** The ?res query value, for comparing scales on the device. */
  override?: string | null;
};

const clampScale = (scale: number) => Math.min(maxRenderScale, Math.max(1, scale));

/** Canvas pixels per playfield pixel: enough to cover the device pixels the playfield fills. */
export function renderScale({ cssWidth, cssHeight, devicePixelRatio, override }: Display) {
  // Only a whole number counts; anything else falls back to the device's own scale.
  if (override && /^\d+$/.test(override)) return clampScale(Number(override));
  const ratio = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const cssScale = Math.min(cssWidth / playfieldWidth, cssHeight / playfieldHeight);
  if (!(cssScale > 0)) return 1;
  return clampScale(Math.ceil(cssScale * ratio));
}
