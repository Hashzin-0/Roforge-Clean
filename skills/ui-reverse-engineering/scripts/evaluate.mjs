#!/usr/bin/env node
// Package-local deterministic fixtures. Root CI inspects this file but does not execute it.
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const cases=JSON.parse(await readFile(join(root,"evals/cases.json"),"utf8"));
const corpus=(await Promise.all(["SKILL.md","references/reconstruction-workflow.md","references/measurement-and-coordinate-model.md","references/hierarchy-and-layout-inference.md","references/roblox-rendering-mapping.md","references/typography-color-and-assets.md","references/visual-validation-and-diagnostics.md","references/tools-and-inspiration.md","checklist.md","SOURCES.md"].map(p=>readFile(join(root,p),"utf8")))).join("\n").toLowerCase();
const trigger=/(ui reverse engineering|reverse engineer(?:ing)? (?:a |the )?(?:roblox )?ui|reconstruct(?:ion)? (?:this |a |the )?(?:roblox )?(?:ui|interface)|rebuild (?:this |the )?(?:roblox )?interface from (?:a |the )?(?:screenshot|reference)|reference (?:screenshot|video)|screenshot reconstruction|analyze this (?:ui )?(?:screenshot|mockup)|screenshot|mockup)/i;
const failures=[];
for(const t of cases.positive){if(!trigger.test(t.prompt))failures.push("positive "+t.id+": trigger did not activate");for(const term of t.mustContain??[])if(!corpus.includes(term.toLowerCase()))failures.push("positive "+t.id+": missing "+term);}
for(const t of cases.negative)if(t.mustNotContainSkill&&trigger.test(t.prompt))failures.push("negative "+t.id+": false-positive trigger");
for(const term of cases.requiredConcepts??[])if(!corpus.includes(term.toLowerCase()))failures.push("corpus missing "+term);
if(failures.length){console.error(failures.map(x=>"- "+x).join("\n"));process.exitCode=1;}else console.log("UI Reverse Engineering evals passed: "+cases.positive.length+" positive, "+cases.negative.length+" negative, "+cases.requiredConcepts.length+" concept checks.");
