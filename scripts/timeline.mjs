// Prints the route timeline as a markdown table, for pasting in chat: npm run timeline
// Vite loads the TypeScript modules, so the table comes from the same code the game runs.
import { createServer } from "vite";

const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
try {
  const { timelineMarkdown, timelineRows } = await server.ssrLoadModule("/src/timeline.ts");
  const { defaultTuning } = await server.ssrLoadModule("/src/tuning.ts");
  console.log(timelineMarkdown(timelineRows(defaultTuning)));
} finally {
  await server.close();
}
