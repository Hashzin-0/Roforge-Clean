#!/usr/bin/env node
// Package-local validator. Root CI inspects Skill scripts as files and does not execute them.
import { readFile, readdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const required = [
  "SKILL.md", "manifest.json", "CHANGELOG.md", "SOURCES.md", "checklist.md",
  "references/architecture-foundations.md", "references/layers-navigation-and-routing.md",
  "references/components-and-feature-modules.md", "references/state-dataflow-and-network-boundary.md",
  "references/lifecycle-bootstrap-and-cleanup.md", "references/framework-selection-and-integration.md",
  "references/testing-accessibility-and-performance.md", "references/libraries-tools-and-inspiration.md",
  "examples/README.md", "examples/feature-based-ui-system.md", "examples/navigation-and-modal-stack.md",
  "examples/imperative-to-modular-migration.md", "evals/README.md", "evals/cases.json"
];
const errors = [];
for (const path of required) {
  try { await readFile(join(root, path), "utf8"); }
  catch { errors.push("missing " + path); }
}
let manifest, cases, skill;
try { manifest = JSON.parse(await readFile(join(root, "manifest.json"), "utf8")); }
catch { errors.push("invalid manifest JSON"); }
try { cases = JSON.parse(await readFile(join(root, "evals/cases.json"), "utf8")); }
catch { errors.push("invalid eval cases JSON"); }
try { skill = await readFile(join(root, "SKILL.md"), "utf8"); }
catch {}
if (manifest) {
  if (manifest.name !== "roblox-ui-architecture") errors.push("manifest name mismatch");
  for (const path of [manifest.entrypoint, ...(manifest.references ?? []), manifest.evaluation?.cases, manifest.evaluation?.runner, manifest.validation?.runner]) {
    if (!path) continue;
    try { await readFile(resolve(root, path), "utf8"); }
    catch { errors.push("manifest path missing " + path); }
  }
}
if (skill && (!skill.startsWith("---\n") || !/^name:\s*roblox-ui-architecture\s*$/m.test(skill))) errors.push("SKILL.md frontmatter mismatch");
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
        try { await readFile(resolved, "utf8"); }
        catch { errors.push("broken link " + path + " -> " + target); }
      }
    }
  }
}
await walk(root);
if (errors.length) { console.error(errors.map((error) => "- " + error).join("\n")); process.exitCode = 1; }
else console.log("Roblox UI Architecture package validation passed.");
