#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const required = [
  "SKILL.md", "manifest.json", "CHANGELOG.md", "SOURCES.md", "checklist.md",
  "references/domain-model.md", "references/persistence-and-session-ownership.md",
  "references/secure-mutations-and-transactions.md", "references/creature-collection-and-eggs.md",
  "references/equipment-tools-and-loadouts.md", "references/ui-data-contracts-and-performance.md",
  "references/economy-trading-and-monetization.md", "references/libraries-assets-and-inspiration.md",
  "examples/README.md", "examples/creature-collection-model.md",
  "examples/transactional-consume-equip.md", "evals/README.md", "evals/cases.json",
];
const errors = [];
for (const path of required) {
  try { await readFile(join(root, path), "utf8"); }
  catch { errors.push("Missing required file: " + path); }
}
try {
  const manifest = JSON.parse(await readFile(join(root, "manifest.json"), "utf8"));
  if (manifest.name !== "game-inventory-architect") errors.push("Manifest name mismatch");
  for (const path of manifest.references ?? []) {
    try { await readFile(join(root, path), "utf8"); }
    catch { errors.push("Manifest reference missing: " + path); }
  }
} catch { errors.push("Invalid manifest.json"); }
try {
  const cases = JSON.parse(await readFile(join(root, "evals/cases.json"), "utf8"));
  if (!cases.positive?.length || !cases.negative?.length) errors.push("Positive and negative eval cases are required");
} catch { errors.push("Invalid evals/cases.json"); }
if (errors.length) {
  console.error(errors.map((error) => "- " + error).join("\n"));
  process.exitCode = 1;
} else {
  console.log("Game Inventory Architect package structure is valid.");
}
