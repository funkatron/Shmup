// Vector lettering for the arcade display and the menus: capitals, digits and a few marks, each traced as straight
// strokes on a 6 × 10 grid, like the rest of the game's line art. Zero carries a slash so it never
// reads as O. Shared by the arcade display (src/arcade-display.ts); drawing stays with the caller.

/** A glyph's strokes, each a polyline of x, y pairs on the 6 × 10 grid, y downward. */
type Glyph = readonly (readonly number[])[];

export const glyphCell = { width: 6, height: 10 };

const glyphs: Record<string, Glyph> = {
  A: [
    [0, 10, 0, 3, 3, 0, 6, 3, 6, 10],
    [0, 6, 6, 6],
  ],
  B: [
    [0, 0, 0, 10, 5, 10, 6, 9, 6, 6, 5, 5, 0, 5],
    [0, 0, 4.5, 0, 5.5, 1, 5.5, 4, 4.5, 5],
  ],
  C: [[6, 0, 0, 0, 0, 10, 6, 10]],
  D: [[0, 0, 0, 10, 4, 10, 6, 8, 6, 2, 4, 0, 0, 0]],
  E: [
    [6, 0, 0, 0, 0, 10, 6, 10],
    [0, 5, 4.5, 5],
  ],
  F: [
    [6, 0, 0, 0, 0, 10],
    [0, 5, 4.5, 5],
  ],
  G: [[6, 0, 0, 0, 0, 10, 6, 10, 6, 5, 3, 5]],
  H: [
    [0, 0, 0, 10],
    [6, 0, 6, 10],
    [0, 5, 6, 5],
  ],
  I: [
    [1, 0, 5, 0],
    [3, 0, 3, 10],
    [1, 10, 5, 10],
  ],
  J: [[6, 0, 6, 10, 0, 10, 0, 7]],
  K: [
    [0, 0, 0, 10],
    [6, 0, 0, 6],
    [2, 4, 6, 10],
  ],
  L: [[0, 0, 0, 10, 6, 10]],
  M: [[0, 10, 0, 0, 3, 5, 6, 0, 6, 10]],
  N: [[0, 10, 0, 0, 6, 10, 6, 0]],
  O: [[0, 0, 6, 0, 6, 10, 0, 10, 0, 0]],
  P: [[0, 10, 0, 0, 6, 0, 6, 5, 0, 5]],
  Q: [
    [0, 0, 6, 0, 6, 10, 0, 10, 0, 0],
    [3.5, 7, 6, 10],
  ],
  R: [[0, 10, 0, 0, 6, 0, 6, 5, 0, 5, 6, 10]],
  S: [[6, 1, 5, 0, 1, 0, 0, 1, 0, 4, 1, 5, 5, 5, 6, 6, 6, 9, 5, 10, 1, 10, 0, 9]],
  T: [
    [0, 0, 6, 0],
    [3, 0, 3, 10],
  ],
  U: [[0, 0, 0, 10, 6, 10, 6, 0]],
  V: [[0, 0, 3, 10, 6, 0]],
  W: [[0, 0, 1.5, 10, 3, 5, 4.5, 10, 6, 0]],
  X: [
    [0, 0, 6, 10],
    [6, 0, 0, 10],
  ],
  Y: [
    [0, 0, 3, 5, 6, 0],
    [3, 5, 3, 10],
  ],
  Z: [[0, 0, 6, 0, 0, 10, 6, 10]],
  "0": [
    [0, 0, 6, 0, 6, 10, 0, 10, 0, 0],
    [5, 1.5, 1, 8.5],
  ],
  "1": [
    [1.5, 1.5, 3, 0, 3, 10],
    [1.5, 10, 4.5, 10],
  ],
  "2": [[0, 0, 6, 0, 6, 5, 0, 5, 0, 10, 6, 10]],
  "3": [
    [0, 0, 6, 0, 6, 10, 0, 10],
    [1.5, 5, 6, 5],
  ],
  "4": [[4.5, 10, 4.5, 0, 0, 6.5, 6, 6.5]],
  "5": [[6, 0, 0, 0, 0, 5, 6, 5, 6, 10, 0, 10]],
  "6": [[6, 0, 0, 0, 0, 10, 6, 10, 6, 5, 0, 5]],
  "7": [[0, 0, 6, 0, 6, 10]],
  "8": [
    [0, 0, 6, 0, 6, 10, 0, 10, 0, 0],
    [0, 5, 6, 5],
  ],
  "9": [[6, 5, 0, 5, 0, 0, 6, 0, 6, 10, 0, 10]],
  "+": [
    [3, 2, 3, 8],
    [0, 5, 6, 5],
  ],
  "-": [[1, 5, 5, 5]],
  // The menus' marks: a value's percent sign, a stop, a stroke, and the arrow for a lower value.
  ".": [[2.5, 9, 3.5, 9, 3.5, 10, 2.5, 10, 2.5, 9]],
  "/": [[6, 0, 0, 10]],
  "%": [
    [6, 0, 0, 10],
    [0, 0, 2, 0, 2, 2, 0, 2, 0, 0],
    [4, 8, 6, 8, 6, 10, 4, 10, 4, 8],
  ],
  "<": [[5, 0, 1, 5, 5, 10]],
  // A chevron, for the speed level.
  ">": [[1, 0, 5, 5, 1, 10]],
  // A fighter, for each life left.
  "^": [[3, 0, 6, 9, 3, 7, 0, 9, 3, 0]],
  // A super bomb held: an eight-ray star, as on its chip.
  "@": [
    [3, 0.5, 3, 9.5],
    [-0.5, 5, 6.5, 5],
    [1.4, 3.4, 4.6, 6.6],
    [4.6, 3.4, 1.4, 6.6],
  ],
  // One drone's health: a pip crossed at full health, barred after one hit, and hollow after two.
  "*": [
    [3, 2, 6, 5, 3, 8, 0, 5, 3, 2],
    [1, 5, 5, 5],
    [3, 3, 3, 7],
  ],
  ":": [
    [3, 2, 6, 5, 3, 8, 0, 5, 3, 2],
    [1, 5, 5, 5],
  ],
  "'": [[3, 2, 6, 5, 3, 8, 0, 5, 3, 2]],
};

/** A straight stroke in playfield pixels. */
export type Segment = readonly [x1: number, y1: number, x2: number, y2: number];
export type TextAlign = "left" | "center" | "right";
/** Where and how large a line of text is set: `x` is its left edge, centre or right edge by `align`. */
export type TextSetting = { x: number; y: number; height: number; align?: TextAlign };

/** The gap between characters, as a share of the text's height. */
const spacing = 0.3;
const advanceFor = (height: number) => (glyphCell.width / glyphCell.height + spacing) * height;

/** Whether the font draws `char`; a space and anything it lacks are left blank, one cell wide. */
export const hasGlyph = (char: string) => char.toUpperCase() in glyphs;

/** How wide `text` is at `height`, from the first character's left edge to the last one's right edge. */
export function textWidth(text: string, height: number) {
  const count = [...text].length;
  return count ? count * advanceFor(height) - spacing * height : 0;
}

/** The lines that draw `text` as set, each as x, y pairs in playfield pixels. Lowercase is drawn as capitals. */
export function textLines(text: string, { x, y, height, align = "left" }: TextSetting): number[][] {
  const scale = height / glyphCell.height,
    advance = advanceFor(height),
    width = textWidth(text, height);
  const left = align === "left" ? x : align === "center" ? x - width / 2 : x - width;
  return [...text.toUpperCase()].flatMap((char, index) => {
    const origin = left + index * advance;
    return (glyphs[char] ?? []).map((line) => line.map((v, i) => (i % 2 ? y : origin) + v * scale));
  });
}

/** The same lettering as single straight strokes. */
export function textSegments(text: string, setting: TextSetting): Segment[] {
  const segments: Segment[] = [];
  for (const line of textLines(text, setting))
    for (let i = 2; i < line.length; i += 2) segments.push([line[i - 2], line[i - 1], line[i], line[i + 1]]);
  return segments;
}
