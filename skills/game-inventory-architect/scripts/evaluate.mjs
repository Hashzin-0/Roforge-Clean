#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const corpusFiles = [
  "SKILL.md", "references/domain-model.md", "references/persistence-and-session-ownership.md",
  "references/secure-mutations-and-transactions.md", "references/creature-collection-and-eggs.md",
  "references/equipment-tools-and-loadouts.md", "references/ui-data-contracts-and-performance.md",
  "references/economy-trading-and-monetization.md", "references/libraries-assets-and-inspiration.md",
  "checklist.md", "SOURCES.md",
];
const trigger = /(inventory|backpack|item stack|stacking|equip(?:ment)?|collection|creature roster|egg hatch|datastore|item duplication|item trade|loadout|hotbar)/i;
const cases = JSON.parse(await readFile(join(root, "evals/cases.json"), "utf8"));
const corpus = (await Promise.all(corpusFiles.map((path) => readFile(join(root, path), "utf8")))).join("\n").toLowerCase();
const failures = [];
for (const test of cases.positive) {
  if (!trigger.test(test.prompt)) failures.push(test.id + ": positive trigger did not activate");
  for (const term of test.mustContain ?? []) {
    if (!corpus.includes(term.toLowerCase())) failures.push(test.id + ": missing concept " + term);
  }
}
for (const test of cases.negative) {
  if (test.mustNotContainSkill && trigger.test(test.prompt)) failures.push(test.id + ": false-positive trigger");
}
for (const term of cases.requiredConcepts ?? []) {
  if (!corpus.includes(term.toLowerCase())) failures.push("Corpus missing " + term);
}
if (failures.length) {
  console.error(failures.map((failure) => "- " + failure).join("\n"));
  process.exitCode = 1;
} else {
  console.log("Game Inventory Architect evaluations passed (" + cases.positive.length + " positive, " + cases.negative.length + " negative).");
}
