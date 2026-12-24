#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const corpusFiles = ["SKILL.md","references/shop-domain-and-catalog.md",
"references/marketplace-primitives-and-pricing.md","references/receipts-entitlements-and-reconciliation.md",
"references/economy-policy-and-transaction-ui.md","references/testing-accessibility-and-assets.md",
"checklist.md","SOURCES.md"];
const trigger = /(game shop|shop ui|storefront|in[- ]game shop|robux shop|developer product|game pass|gamepass|marketplaceservice|processreceipt|bindreceipthandler|purchase receipt|shop economy|soft[- ]currency checkout|currency shop|subscription shop|paid random item|paid random|managed pricing|shop catalog)/i;
const cases = JSON.parse(await readFile(join(root, "evals/cases.json"), "utf8"));
const corpus = (await Promise.all(corpusFiles.map((path) => readFile(join(root, path), "utf8")))).join("\\n").toLowerCase();
const failures = [];
for (const test of cases.positive) {
  if (!trigger.test(test.prompt)) failures.push(test.id + ": positive trigger did not activate");
  for (const term of test.mustContain ?? []) if (!corpus.includes(term.toLowerCase())) failures.push(test.id + ": missing " + term);
}
for (const test of cases.negative) if (test.mustNotContainSkill && trigger.test(test.prompt)) failures.push(test.id + ": false-positive trigger");
for (const term of cases.requiredConcepts ?? []) if (!corpus.includes(term.toLowerCase())) failures.push("Corpus missing " + term);
if (failures.length) {
  console.error(failures.join("; "));
  process.exitCode = 1;
} else {
  console.log("Game Shop & Economy UI evaluations passed (" + cases.positive.length + " positive, " + cases.negative.length + " negative).");
}
