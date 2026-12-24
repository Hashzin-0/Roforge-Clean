#!/usr/bin/env node
// Package-local deterministic fixtures. Root CI inspects this file but does not execute it.
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cases = JSON.parse(await readFile(join(root, "evals/cases.json"), "utf8"));
const paths = [
  "SKILL.md", "references/architecture-foundations.md", "references/layers-navigation-and-routing.md",
  "references/components-and-feature-modules.md", "references/state-dataflow-and-network-boundary.md",
  "references/lifecycle-bootstrap-and-cleanup.md", "references/framework-selection-and-integration.md",
  "references/testing-accessibility-and-performance.md", "references/libraries-tools-and-inspiration.md",
  "examples/README.md", "checklist.md", "SOURCES.md"
];
const corpus = (await Promise.all(paths.map((path) => readFile(join(root, path), "utf8")))).join("\n").toLowerCase();
const trigger = /(roblox ui architecture|ui architecture|ui system architecture|modular ui architecture|ui manager|ui layers|ui navigation stack|screen routing|ui state ownership|ui bootstrap|ui dependency injection|ui module boundaries|ui component architecture|client ui architecture|ui architecture decision)/i;
const failures = [];
for (const test of cases.positive) {
  if (!trigger.test(test.prompt)) failures.push("positive " + test.id + ": trigger did not activate");
  for (const term of test.mustContain ?? []) if (!corpus.includes(term.toLowerCase())) failures.push("positive " + test.id + ": missing " + term);
}
for (const test of cases.negative) if (test.mustNotContainSkill && trigger.test(test.prompt)) failures.push("negative " + test.id + ": false-positive trigger");
for (const term of cases.requiredConcepts ?? []) if (!corpus.includes(term.toLowerCase())) failures.push("corpus missing " + term);
if (failures.length) { console.error(failures.map((failure) => "- " + failure).join("\n")); process.exitCode = 1; }
else console.log("Roblox UI Architecture evals passed: " + cases.positive.length + " positive, " + cases.negative.length + " negative, " + cases.requiredConcepts.length + " concept checks.");
