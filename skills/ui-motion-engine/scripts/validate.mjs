#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const required = [
  "SKILL.md", "manifest.json", "CHANGELOG.md", "SOURCES.md", "checklist.md",
  "references/motion-principles.md", "references/tweenservice-deep-dive.md",
  "references/spring-motion.md", "references/orchestration-lifecycle.md",
  "references/accessibility-performance.md", "references/studio-workflow-assets.md",
  "examples/README.md", "examples/microinteractions.md", "examples/menu-transition.md",
  "examples/reward-reveal-sequence.md", "evals/README.md", "evals/cases.json"
];
const errors = [];
for (const path of required) {
  try { await readFile(join(root, path), "utf8"); }
  catch { errors.push("Missing required file: " + path); }
}
let manifest, cases, skill;
try { manifest = JSON.parse(await readFile(join(root, "manifest.json"), "utf8")); }
catch { errors.push("Invalid manifest JSON"); }
try { cases = JSON.parse(await readFile(join(root, "evals/cases.json"), "utf8")); }
catch { errors.push("Invalid eval cases JSON"); }
try { skill = await readFile(join(root, "SKILL.md"), "utf8"); }
catch {}
if (manifest) {
  if (manifest.name !== "ui-motion-engine") errors.push("Manifest name mismatch");
  if (manifest.version !== "1.0.0") errors.push("Manifest version mismatch");
  for (const path of [manifest.entrypoint, ...(manifest.references ?? []), manifest.evaluation?.cases, manifest.evaluation?.runner, manifest.validation?.runner]) {
    if (!path) continue;
    try { await readFile(resolve(root, path), "utf8"); }
    catch { errors.push("Manifest path missing: " + path); }
  }
}
if (skill && (!skill.startsWith("---\n") || !/^name:\s*ui-motion-engine\s*$/m.test(skill))) errors.push("SKILL.md frontmatter mismatch");
if (cases && (!Array.isArray(cases.positive) || !Array.isArray(cases.negative) || cases.positive.length < 3 || cases.negative.length < 4)) errors.push("Expected at least 3 positive and 4 negative eval cases");
if (errors.length) { console.error(errors.map(x => "- " + x).join("\n")); process.exitCode = 1; }
else console.log("UI Motion Engine package validation passed.");
