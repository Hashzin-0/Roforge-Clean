import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url))
});

const config = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  // Obsidian Desktop loads community plugins as CommonJS.
  {files: ["plugins/roforge-offline-sync/*.cjs"],rules: {"@typescript-eslint/no-require-imports": "off"}},
  {
    ignores: [".next/**", "src/lib/cat-cursor/runtime.js", "node_modules/**", "coverage/**", "vaults/**", "**/dist/**", "next-env.d.ts"]
  }
];
export default config;
