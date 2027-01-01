// What every screen of lettering must keep to, for the tests of each.
import { expect } from "vitest";
import { playfieldHeight, playfieldWidth } from "./resolution";
import type { ArtText } from "./title-art";
import { hasGlyph, textWidth } from "./vector-font";

const edge = 8;

/** Every character can be drawn, and no line of text comes near the playfield's edges. */
export function expectDrawable(texts: readonly ArtText[]) {
  for (const { text, x, y, height, align } of texts) {
    for (const char of text.replaceAll(" ", "")) expect(hasGlyph(char), `"${char}" in "${text}"`).toBe(true);
    const width = textWidth(text, height);
    const left = align === "left" ? x : align === "center" ? x - width / 2 : x - width;
    expect(left, text).toBeGreaterThanOrEqual(edge);
    expect(left + width, text).toBeLessThanOrEqual(playfieldWidth - edge);
    expect(y, text).toBeGreaterThanOrEqual(edge);
    expect(y + height, text).toBeLessThanOrEqual(playfieldHeight - edge);
  }
}

/** No two lines of text share any ground. */
export function expectApart(texts: readonly ArtText[]) {
  const boxes = texts.map(({ text, x, y, height, align }) => {
    const width = textWidth(text, height);
    const left = align === "left" ? x : align === "center" ? x - width / 2 : x - width;
    return { text, left, right: left + width, top: y, foot: y + height };
  });
  boxes.forEach((a, i) => {
    for (const b of boxes.slice(i + 1)) {
      const apart = a.right <= b.left || b.right <= a.left || a.foot <= b.top || b.foot <= a.top;
      expect(apart, `"${a.text}" and "${b.text}"`).toBe(true);
    }
  });
}
