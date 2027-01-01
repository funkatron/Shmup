// The stage's name over the fly-in of a flight begun from the title, and the district's when a lost run goes on
// (M3, piece 8). The demo and playtest links show none: they are for looking at one thing at once.
import { playfieldWidth } from "./resolution";
import { artColor, type ArtText } from "./title-art";

const strings = { stage: "STAGE 1", name: "GLASS MERIDIAN" };

export type StageCard = { top: string; name: string };

/** The card a flight opens with, if any. `continued` is the name of the place a lost run goes on from. */
export function stageCard(flight: { demo: boolean; fromLink: boolean; continued?: string }): StageCard | undefined {
  if (flight.demo || flight.fromLink) return undefined;
  return { top: strings.stage, name: flight.continued?.toUpperCase() ?? strings.name };
}

const fadeSeconds = 0.4;
/** How strongly the card shows with `secondsLeft` of the fly-in to go. */
export const stageCardOpacity = (secondsLeft: number) => Math.max(0, Math.min(1, secondsLeft / fadeSeconds));

/** The card's two lines, above the fighter's close-up. */
export function stageCardTexts({ top, name }: StageCard, opacity: number): ArtText[] {
  const line = { x: playfieldWidth / 2, align: "center", opacity } as const;
  return [
    { ...line, text: top, y: 70, height: 9, color: artColor.gold, width: 1.2 },
    { ...line, text: name, y: 90, height: 16, color: artColor.cyan, width: 1.8, glow: 5 },
  ];
}
