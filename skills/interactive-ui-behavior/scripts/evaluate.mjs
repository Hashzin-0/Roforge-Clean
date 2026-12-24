#!/usr/bin/env node
// Package-local deterministic evaluator. Root CI inspects this file as data and does not execute it.
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cases = JSON.parse(await readFile(join(root, "evals/cases.json"), "utf8"));
const paths = [
  "SKILL.md", "references/button-states-and-activation.md", "references/input-routing-and-contexts.md",
  "references/focus-selection-and-navigation.md", "references/drag-gesture-and-drop.md",
  "references/async-feedback-and-optimistic-ui.md", "references/lifecycle-concurrency-and-safety.md",
  "references/testing-and-accessibility.md", "references/libraries-and-inspiration.md", "checklist.md", "SOURCES.md"
];
const corpus = (await Promise.all(paths.map((path) => readFile(join(root, path), "utf8")))).join("\n").toLowerCase();
const trigger = /(interactive ui behavior|ui interaction behavior|interactive controls|button behavior|button controller|ui state machine|ui activation|guibutton\.activated|secondaryactivated|uidragdetector|inputcontext|inputaction|gamepad focus|ui focus navigation|drag and drop ui|draggable ui|ui gesture|slider interaction|duplicate ui activation|ui input routing|press[- ]and[- ]hold|confirm button|button fires twice)/i;
const failures = [];
for (const test of cases.positive) {
  if (!trigger.test(test.prompt)) failures.push("positive " + test.id + ": trigger did not activate");
  for (const term of test.mustContain ?? []) if (!corpus.includes(term.toLowerCase())) failures.push("positive " + test.id + ": missing " + term);
}
for (const test of cases.negative) if (test.mustNotContainSkill && trigger.test(test.prompt)) failures.push("negative " + test.id + ": false-positive trigger");
for (const term of cases.requiredConcepts ?? []) if (!corpus.includes(term.toLowerCase())) failures.push("corpus missing " + term);
if (failures.length) { console.error(failures.map((failure) => "- " + failure).join("\n")); process.exitCode = 1; }
else console.log("Interactive UI Behavior evals passed: " + cases.positive.length + " positive, " + cases.negative.length + " negative, " + cases.requiredConcepts.length + " concept checks.");
