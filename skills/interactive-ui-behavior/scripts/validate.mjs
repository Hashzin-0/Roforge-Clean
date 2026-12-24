#!/usr/bin/env node
// Package-local deterministic validator. Root CI inspects this file as data and does not execute it.
import { readFile, readdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const required = [
  "SKILL.md", "manifest.json", "CHANGELOG.md", "SOURCES.md", "checklist.md",
  "references/button-states-and-activation.md", "references/input-routing-and-contexts.md",
  "references/focus-selection-and-navigation.md", "references/drag-gesture-and-drop.md",
  "references/async-feedback-and-optimistic-ui.md", "references/lifecycle-concurrency-and-safety.md",
  "references/testing-and-accessibility.md", "references/libraries-and-inspiration.md",
  "examples/stateful-action-button.md", "examples/draggable-slider.md", "examples/contextual-menu-and-focus.md",
  "evals/README.md", "evals/cases.json"
];
const errors = [];
for (const path of required) {
  try { await readFile(join(root, path), "utf8"); } catch { errors.push("missing " + path); }
}
let manifest, cases, skill;
try { manifest = JSON.parse(await readFile(join(root, "manifest.json"), "utf8")); } catch { errors.push("invalid manifest JSON"); }
try { cases = JSON.parse(await readFile(join(root, "evals/cases.json"), "utf8")); } catch { errors.push("invalid eval cases JSON"); }
try { skill = await readFile(join(root, "SKILL.md"), "utf8"); } catch {}
if (manifest) {
  if (manifest.name !== "interactive-ui-behavior") errors.push("manifest name mismatch");
  for (const path of [manifest.entrypoint, ...(manifest.references ?? []), manifest.evaluation?.cases, manifest.evaluation?.runner, manifest.validation?.runner]) {
    if (!path) continue;
    try { await readFile(resolve(root, path), "utf8"); } catch { errors.push("manifest path missing " + path); }
  }
}
if (skill && (!skill.startsWith("---\n") || !/^name:\s*interactive-ui-behavior\s*$/m.test(skill))) errors.push("SKILL.md frontmatter mismatch");
if (cases && (!Array.isArray(cases.positive) || !Array.isArray(cases.negative) || !Array.isArray(cases.requiredConcepts) || !cases.positive.length || !cases.negative.length)) errors.push("evals require positive, negative and requiredConcepts");
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (entry.name.endsWith(".md")) {
      const body = await readFile(path, "utf8");
      for (const match of body.matchAll(/\]\(([^)]+)\)/g)) {
        const target = match[1].split("#")[0];
        if (!target || /^[a-z]+:\/\//i.test(target) || target.startsWith("mailto:")) continue;
        const resolved = resolve(dir, target);
        if (!resolved.startsWith(resolve(root, ".."))) { errors.push("link escapes skills root " + path + " -> " + target); continue; }
        try { await readFile(resolved, "utf8"); } catch { errors.push("broken link " + path + " -> " + target); }
      }
    }
  }
}
await walk(root);
if (errors.length) { console.error(errors.map((error) => "- " + error).join("\n")); process.exitCode = 1; }
else console.log("Interactive UI Behavior package validation passed.");
