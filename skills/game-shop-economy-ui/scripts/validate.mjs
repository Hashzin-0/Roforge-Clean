#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const required = ["SKILL.md","manifest.json","CHANGELOG.md","SOURCES.md","checklist.md",
"references/shop-domain-and-catalog.md","references/marketplace-primitives-and-pricing.md",
"references/receipts-entitlements-and-reconciliation.md","references/economy-policy-and-transaction-ui.md",
"references/testing-accessibility-and-assets.md","examples/README.md","examples/storefront-catalog.md",
"examples/soft-currency-checkout.md","examples/robux-product-purchase.md","evals/README.md","evals/cases.json",
"scripts/validate.mjs","scripts/evaluate.mjs"];
const errors = [];
for (const path of required) {
  try { await readFile(join(root, path), "utf8"); }
  catch { errors.push("Missing required file: " + path); }
}
try {
  const manifest = JSON.parse(await readFile(join(root, "manifest.json"), "utf8"));
  if (manifest.name !== "game-shop-economy-ui") errors.push("Manifest name mismatch");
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
  console.error(errors.join("; "));
  process.exitCode = 1;
} else {
  console.log("Game Shop & Economy UI package structure is valid.");
}
