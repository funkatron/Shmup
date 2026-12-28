// One adjustable value, as the design tools and the ?tune panel show it: its key, label, group,
// the game's own value, and the slider's range and unit.
export type SliderParam = {
  key: string;
  label: string;
  group: string;
  /** The game's own value. */
  def: number;
  min: number;
  max: number;
  step: number;
  unit: string;
};
export type SliderValues = Record<string, number>;

export const sliderParam = (
  key: string,
  label: string,
  group: string,
  def: number,
  min: number,
  max: number,
  step: number,
  unit = "",
): SliderParam => ({ key, label, group, def, min, max, step, unit });

/** The unit of a value that is a switch: 1 on, 0 off. */
export const onOffUnit = "onoff";
/** The unit of a count whose top value stands for no limit at all. */
export const unlimitedAtTopUnit = "unlimited at top";
const unspacedUnits = new Set(["°", "%", "/s", "×"]);
const valueFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 2, useGrouping: false });
const onOffText = { on: "On", off: "Off" };
const unlimitedText = "Unlimited";

/** A value as shown beside its slider and in copied text: "8/s", "41 px", "On". */
export function sliderValueText(q: SliderParam, value: number) {
  if (q.unit === onOffUnit) return value ? onOffText.on : onOffText.off;
  if (q.unit === unlimitedAtTopUnit) return value >= q.max ? unlimitedText : valueFormat.format(value);
  const separator = q.unit && !unspacedUnits.has(q.unit) ? " " : "";
  return `${valueFormat.format(value)}${separator}${q.unit}`;
}

/** Each slider's own value. */
export const sliderDefaults = (params: SliderParam[]): SliderValues =>
  Object.fromEntries(params.map((q) => [q.key, q.def]));

/** The sliders whose value differs from the game's own. */
export const changedSliders = (params: SliderParam[], values: SliderValues) =>
  params.filter((q) => values[q.key] !== q.def);
