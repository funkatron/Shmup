import Phaser from "phaser";

export const phosphorSettings = { intensity: 0.3, burnMs: 800, persistenceMs: 380 } as const;
const profiles = {
  scout: [12, 28, 0.42, 0x68e7e3],
  missile: [12, 30, 0.42, 0xff648a],
  striker: [12, 34, 0.42, 0x68e7e3],
  raider: [18, 48, 0.55, 0xff795a],
  stalker: [24, 65, 0.7, 0xb7ed78],
  frigate: [32, 85, 0.9, 0xffaa66],
  flak: [22, 56, 0.6, 0xff7a4d],
  tank: [24, 62, 0.65, 0xff7a4d],
  sam: [26, 68, 0.7, 0xff7a4d],
  gunboat: [26, 68, 0.7, 0xff7a4d],
  traincar: [32, 80, 0.85, 0xff7a4d],
  bastion: [32, 72, 0.85, 0xb39af9],
  carrier: [40, 105, 1, 0xffaa66],
  reaper: [48, 125, 1.2, 0xff795a],
  patrol: [64, 155, 1.4, 0xffaa66],
  boss: [128, 260, 2.2, 0xffaa66],
} as const;
export type BlastClass = keyof typeof profiles;

/** How far a blast has been carried from where it started, at an age in milliseconds. */
export type BlastCarry = (ageMs: number) => { x: number; y: number };

/** A blast at (x, y). With carry, it moves with something, such as a building on scrolling ground. */
export function phosphorBlast(scene: Phaser.Scene, x: number, y: number, kind: BlastClass, carry?: BlastCarry) {
  const [count, radius, scale, color] = profiles[kind];
  const { intensity, burnMs, persistenceMs } = phosphorSettings;
  const duration = 2200 * scale;
  const ink = scene.add.graphics().setDepth(-0.35).setBlendMode(Phaser.BlendModes.ADD);
  const clock = { age: 0 };
  const render = () => {
    const t = clock.age,
      p = Math.min(1, t / duration),
      fade = Math.pow(1 - p, 0.8);
    ink.clear();
    if (carry) {
      const offset = carry(t);
      ink.setPosition(offset.x, offset.y);
    }
    for (let i = 0; i < count; i++) {
      const a = i * 2.399963,
        k = 0.5 + 0.5 * Math.sin(i * 78.23);
      // Sample earlier positions to simulate phosphor persistence without a framebuffer.
      for (let j = 3; j >= 0; j--) {
        const lag = (j * persistenceMs) / 3,
          age = t - lag;
        if (age < 0 || age >= duration) continue;
        const q = age / duration,
          f = Math.pow(1 - q, 0.8) * Math.exp(-lag / (persistenceMs * 0.38));
        const head = 3 + radius * (0.55 + 0.45 * k) * Math.pow(q, 0.72);
        const tail = Math.max(0, head - (12 + 30 * k) * scale * (1 - q));
        const dx = Math.cos(a),
          dy = Math.sin(a);
        const heat = Math.exp(-age / burnMs);
        ink
          .lineStyle(7 * scale, color, f * intensity * 0.14)
          .lineBetween(x + dx * tail, y + dy * tail, x + dx * head, y + dy * head);
        ink
          .lineStyle(2.5 * scale, color, f * intensity * 0.55)
          .lineBetween(x + dx * tail, y + dy * tail, x + dx * head, y + dy * head);
        ink
          .lineStyle(Math.max(0.7, scale), 0xfffff5, f * intensity * (0.35 + 0.65 * heat))
          .lineBetween(x + dx * tail, y + dy * tail, x + dx * head, y + dy * head);
      }
    }
    if (t < duration) {
      for (let i = 0; i < 5; i++) {
        const age = t - i * 25;
        if (age < 0) continue;
        const r = (4 + age * 0.065) * scale * (0.65 + i * 0.12);
        const a = Math.exp(-age / burnMs) * intensity * fade;
        const pts = Array.from({ length: 10 }, (_, j) => {
          const angle = (j * Math.PI * 2) / 10 + i * 0.7,
            rr = r * (0.85 + 0.15 * Math.sin(j * 19 + i));
          return { x: x + Math.cos(angle) * rr, y: y + Math.sin(angle) * rr };
        });
        ink.lineStyle(8 * scale, color, a * 0.18).strokePoints(pts, true);
        ink.lineStyle(1.8 * scale, 0xfffffa, a * 0.8).strokePoints(pts, true);
      }
      const heat = Math.exp(-t / burnMs) * intensity * fade;
      for (let i = 5; i >= 1; i--)
        ink.fillStyle(i === 1 ? 0xffffff : color, heat * (i === 1 ? 0.9 : 0.07)).fillCircle(x, y, i * 4 * scale);
    }
  };
  render();
  scene.tweens.add({
    targets: clock,
    age: duration + persistenceMs,
    duration: duration + persistenceMs,
    onUpdate: render,
    onComplete: () => ink.destroy(),
  });
}
