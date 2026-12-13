// ESLint's and typescript-eslint's recommended rules. eslint-config-prettier turns off the
// style rules, because Prettier owns formatting.
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  // Command-line scripts run in Node and print to the terminal.
  { files: ["scripts/**/*.mjs"], languageOptions: { globals: { console: "readonly" } } },
);
