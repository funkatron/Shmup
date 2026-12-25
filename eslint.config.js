// ESLint's and typescript-eslint's recommended rules. eslint-config-prettier turns off the
// style rules, because Prettier owns formatting.
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

export default tseslint.config(
  { ignores: ["dist/**", "tools/dist/**", "node_modules/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  // Command-line scripts run in Node and print to the terminal.
  {
    files: ["scripts/**/*.mjs"],
    languageOptions: { globals: { console: "readonly" } },
  },
  // The trace recorder and the smoke test run in Node, and the functions they hand to page.evaluate run in the page.
  {
    files: ["tools/trace/*.mjs", "tools/smoke/*.mjs"],
    languageOptions: {
      globals: {
        console: "readonly",
        process: "readonly",
        window: "readonly",
        document: "readonly",
        navigator: "readonly",
        KeyboardEvent: "readonly",
        Event: "readonly",
        requestAnimationFrame: "readonly",
        setTimeout: "readonly",
        clearTimeout: "readonly",
      },
    },
  },
  // The enemy behavior tool keeps each enemy's preview state as a free-form record, and passes a
  // canvas stand-in where the game's art expects Phaser's Graphics.
  { files: ["tools/**/*.ts"], rules: { "@typescript-eslint/no-explicit-any": "off" } },
);
