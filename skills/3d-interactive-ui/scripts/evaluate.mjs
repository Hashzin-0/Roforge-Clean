#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const cases=JSON.parse(await readFile(join(root,"evals/cases.json"),"utf8"));
const corpus=(await Promise.all(["SKILL.md","references/container-selection.md","references/interaction-and-input.md","references/viewportframe-workflows.md","references/security-and-networking.md","references/animation-performance.md"].map(p=>readFile(join(root,p),"utf8")))).join("\n").toLowerCase();
const failures=[],trigger=/(surfacegui|billboardgui|hologram|diegetic|world[- ]space|terminal|floating ui|3d hub|hub station|kiosk|cockpit display)/i;
for(const t of cases.positive){if(!trigger.test(t.prompt))failures.push("positive "+t.id+": trigger did not activate");for(const term of t.mustContain??[])if(!corpus.includes(term.toLowerCase()))failures.push("positive "+t.id+": missing "+term);}
for(const t of cases.negative)if(t.mustNotContainSkill&&trigger.test(t.prompt))failures.push("negative "+t.id+": false-positive trigger");
for(const term of cases.requiredConcepts??[])if(!corpus.includes(term.toLowerCase()))failures.push("corpus missing "+term);
if(failures.length){console.error(failures.map(x=>"- "+x).join("\n"));process.exitCode=1;}else console.log("3D Interactive UI evals passed: "+cases.positive.length+" positive, "+cases.negative.length+" negative, "+cases.requiredConcepts.length+" concept checks");
