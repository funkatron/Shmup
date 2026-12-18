// What a slider measures, drawn on the play area while it is being changed, so each value shows
// its zero point: heights from the top edge, reaches from a centre line, spreads around the aim.
import type { P } from "./paths";

const W = 360;
/** Where height rulers stand, clear of most enemies' paths. */
const rulerX = 16;
/** How far out fan and arc wedges reach when they have no length of their own. */
const wedgeRadius = 90;
/** The stalker's inner offset from the centre line, before its `spread`. */
const stalkerInnerOffset = 15;

type Point = { x: number; y: number };
export type Guide =
  | { kind: "line"; from: Point; to: Point }
  | { kind: "measure"; from: Point; to: Point; label: string }
  | { kind: "wedge"; at: Point; radius: number; from: number; to: number; label: string }
  | { kind: "circle"; at: Point; radius: number; label: string };

export type GuideContext = {
  /** The enemy being shown, by the tool's id. */
  enemy: string;
  /** The first ship's position now. */
  anchor: Point;
  /** Every ship's position now; arcs and blade reach are drawn around each. */
  anchors: Point[];
  /** The middle ship's position with the measured value set to 0, the centre its weave swings about. */
  zeroed: Point;
  /** The fighter's position. */
  ship: Point;
  /** Each ship's centre line and the share of `sweep` it reaches (the Reaper twins reach half). */
  centres: { x: number; share: number }[];
};

const across = (y: number): Guide => ({ kind: "line", from: { x: 0, y }, to: { x: W, y } });
const ruler = (from: number, to: number, label: string): Guide => ({
  kind: "measure",
  from: { x: rulerX, y: from },
  to: { x: rulerX, y: to },
  label,
});
const degrees = (angle: number) => (angle * Math.PI) / 180;
/** Keeps a guide's row on screen while its enemy is still entering from above. */
const onScreen = (y: number) => Math.min(460, Math.max(20, y));

/** The guides for slider `key` (in `unit`) at the values `values`, or none if it measures no place. */
export function measurementGuides(key: string, unit: string, values: P, context: GuideContext): Guide[] {
  const value = values[key];
  const { anchor, ship } = context;
  const wedges = (radius: number, label: string): Guide[] =>
    context.anchors.map((at) => {
      const aim = Math.atan2(ship.y - at.y, ship.x - at.x);
      return { kind: "wedge", at, radius, from: aim - degrees(value) / 2, to: aim + degrees(value) / 2, label };
    });
  // Reaches are drawn along the enemy's patrol line when it has one, else where it is now.
  const reachY = onScreen(values.height ?? values.top ?? anchor.y);
  switch (key) {
    case "height":
    case "top":
      return [across(value), ruler(0, value, `${value} px below the top`)];
    case "dive":
      return [
        across(values.top),
        across(values.top + value),
        ruler(values.top, values.top + value, `${value} px below its highest point`),
      ];
    case "bob":
      return [
        across(values.height - value),
        across(values.height + value),
        ruler(values.height - value, values.height + value, `${value} px above and below its patrol line`),
      ];
    case "sweep":
    case "sway":
      return context.centres.flatMap(({ x, share }) => [
        { kind: "line", from: { x, y: 0 }, to: { x, y: 480 } } as Guide,
        {
          kind: "measure",
          from: { x: x - value * share, y: reachY },
          to: { x: x + value * share, y: reachY },
          label: `${value * share} px either side`,
        } as Guide,
      ]);
    case "weave":
      return [
        {
          kind: "measure",
          from: { x: context.zeroed.x - value, y: onScreen(context.zeroed.y + 30) },
          to: { x: context.zeroed.x + value, y: onScreen(context.zeroed.y + 30) },
          label: `${value} px either side`,
        },
      ];
    case "fanSpread":
    case "beamArc":
    case "bladeArc":
      return wedges(key === "bladeArc" ? values.bladeLength : wedgeRadius, `${value}°, centred on the aim`);
    case "spread":
      if (unit === "°") return wedges(wedgeRadius, `${value}°, centred on the aim`);
      return [
        { kind: "line", from: { x: W / 2, y: 0 }, to: { x: W / 2, y: 480 } },
        {
          kind: "measure",
          from: { x: W / 2 + stalkerInnerOffset, y: onScreen(anchor.y) },
          to: { x: W / 2 + stalkerInnerOffset + value, y: onScreen(anchor.y) },
          label: `${value} px beyond the first ${stalkerInnerOffset}`,
        },
      ];
    case "curtainWidth":
      return [
        {
          kind: "measure",
          from: { x: anchor.x - value / 2, y: anchor.y + 40 },
          to: { x: anchor.x + value / 2, y: anchor.y + 40 },
          label: `${value} px between the outermost shots`,
        },
      ];
    case "bladeLength":
      return context.anchors.map((at) => ({ kind: "circle", at, radius: value, label: `${value} px from its centre` }));
    case "fearRadius":
      return context.anchors.map((at) => ({
        kind: "circle",
        at,
        radius: value,
        label: `others keep ${value} px away`,
      }));
    case "holdFireRadius":
      return context.anchors.map((at) => ({
        kind: "circle",
        at,
        radius: value,
        label: `others hold fire inside ${value} px`,
      }));
    case "safe":
      return [{ kind: "circle", at: ship, radius: value, label: `holds fire inside ${value} px` }];
    default:
      return [];
  }
}
