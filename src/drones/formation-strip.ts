// The drone formation in use, and the strip of formation pictograms at the foot of the playfield:
// it shows for a moment after the formation or the number of flying drones changes, then hides.
// The scene keeps the page's formation label and the cockpit voice, which it sets from `cycle`.
import type Phaser from "phaser";
import {
  formationHud,
  formationHudAlpha,
  formationHudCentres,
  formationIcons,
  formationNames,
  type FormationName,
} from "../formation-hud";

// The fighter, drones and drone beams in their game colours. The current one is lit and underlined.
const shipColor = 0x62fff4;
const droneColor = 0xe1bfff;
const beamColor = 0x5bdcff;
const dimAlpha = 0.3;

type Point = { x: number; y: number };

export class FormationStrip {
  /** Index into `formationNames` of the formation in use. */
  formation = 0;
  private showSeconds = 0;
  // What the strip last drew, so it redraws only when that changes.
  private drawn = "";
  private droneCount = 0;

  get name(): FormationName {
    return formationNames[this.formation];
  }

  reset() {
    this.formation = 0;
    this.showSeconds = 0;
    this.drawn = "";
    this.droneCount = 0;
  }

  /** Moves to the next formation, shows the strip, and returns the new formation's name. */
  cycle(): FormationName {
    this.formation = (this.formation + 1) % formationNames.length;
    this.showSeconds = formationHud.showSeconds;
    return this.name;
  }

  /** Draws one frame of the strip on `ink`, with `flying` drones visible. */
  draw(ink: Phaser.GameObjects.Graphics, seconds: number, flying: number) {
    if (flying !== this.droneCount) {
      this.droneCount = flying;
      this.showSeconds = formationHud.showSeconds;
    }
    const alpha = flying ? formationHudAlpha(this.showSeconds) : 0;
    this.showSeconds = Math.max(0, this.showSeconds - seconds);
    ink.setAlpha(alpha);
    const state = alpha > 0 ? String(this.formation) : "hidden";
    if (state === this.drawn) return;
    this.drawn = state;
    ink.clear();
    if (!alpha) return;
    const half = formationHud.box / 2;
    formationHudCentres().forEach((centre, index) => {
      const icon = formationIcons[formationNames[index]],
        current = index === this.formation,
        alpha = current ? 1 : dimAlpha;
      const at = (point: Point) => ({ x: centre.x + point.x, y: centre.y + point.y });
      ink.lineStyle(1, beamColor, alpha * 0.7);
      for (const mark of icon.marks) ink.strokePoints(mark.map(at), false);
      ink.fillStyle(droneColor, alpha);
      for (const pip of icon.pips.map(at)) ink.fillCircle(pip.x, pip.y, 1.3);
      const ship = at(icon.ship);
      ink.lineStyle(1.2, shipColor, alpha);
      ink.strokeTriangle(ship.x, ship.y - 3, ship.x + 2.5, ship.y + 2, ship.x - 2.5, ship.y + 2);
      if (!current) return;
      ink.lineStyle(1.5, droneColor, 1);
      ink.lineBetween(centre.x - half + 2, centre.y + half + 1, centre.x + half - 2, centre.y + half + 1);
    });
  }
}
