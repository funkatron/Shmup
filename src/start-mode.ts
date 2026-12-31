// Which screen an address opens. The game's bare address opens the title; a playtest link, which names an
// encounter, a loadout or tune mode, opens its flight at once, as it always has; the demo's link opens the demo.

export type StartMode = "title" | "flight" | "demo";

/** The names the two scenes go by in Phaser. */
export const sceneKeys = { flight: "flight", title: "title" } as const;

/** Address parameters that ask for a flight straight away. */
const flightParams = ["encounter", "loadout", "tune"] as const;
const demoMode = "demo";

/** The screen `search` (a `location.search`) opens. */
export function startMode(search: string): StartMode {
  const params = new URLSearchParams(search);
  if (params.get("mode") === demoMode) return "demo";
  return flightParams.some((name) => params.has(name)) ? "flight" : "title";
}
