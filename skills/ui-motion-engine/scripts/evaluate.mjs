#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const cases = JSON.parse(await readFile(join(root, "evals/cases.json"), "utf8"));
const corpusFiles = [
  "SKILL.md", "references/tweenservice-deep-dive.md", "references/spring-motion.md",
  "references/orchestration-lifecycle.md", "references/accessibility-performance.md"
];
const corpus = (await Promise.all(corpusFiles.map(path => readFile(join(root, path), "utf8")))).join("\n").toLowerCase();
const trigger = /(ui motion|motion design|microinteraction|tweenservice|tween(s|ing)?|easing|spring motion|ui animation|ui transition|animation choreography|staggered (ui|reward)|menu transition)/i;
const failures = [];
for (const test of cases.positive) {
  if (!trigger.test(test.prompt)) failures.push("Positive trigger failed: " + test.id);
  for (const term of test.mustContain ?? []) if (!corpus.includes(term.toLowerCase())) failures.push(test.id + " missing concept: " + term);
}
for (const test of cases.negative) if (test.mustNotContainSkill && trigger.test(test.prompt)) failures.push("False positive: " + test.id);
for (const term of cases.requiredConcepts ?? []) if (!corpus.includes(term.toLowerCase())) failures.push("Corpus missing required concept: " + term);
if (failures.length) { console.error(failures.map(x => "- " + x).join("\n")); process.exitCode = 1; }
else console.log("UI Motion Engine evals passed: " + cases.positive.length + " positive, " + cases.negative.length + " negative, " + cases.requiredConcepts.length + " concept checks.");
