#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const cases=JSON.parse(await readFile(join(root,"evals/cases.json"),"utf8"));
const corpusFiles=["SKILL.md","references/responsive-principles.md","references/layout-primitives.md","references/stylequery-and-styling.md","references/safe-areas-and-screen-containers.md","references/input-and-accessibility.md","references/testing-and-device-matrix.md","references/libraries-assets-inspiration.md","checklist.md","SOURCES.md"];
const corpus=(await Promise.all(corpusFiles.map(p=>readFile(join(root,p),"utf8")))).join("\n").toLowerCase();
const trigger=/(responsive ui|responsive layout|adaptive ui|adaptive layout|stylequery|style query|viewportdisplaysize|screeninsets|safe area|safe-area|preferredinput|preferredtextsize|device emulator|mobile ui|phone portrait|landscape layout|cross[- ]platform ui|ui breakpoints|ui overflow audit)/i;
const failures=[];
for(const test of cases.positive){
 if(!trigger.test(test.prompt))failures.push("positive "+test.id+": trigger did not activate");
 for(const term of test.mustContain??[])if(!corpus.includes(term.toLowerCase()))failures.push("positive "+test.id+": missing concept "+term);
}
for(const test of cases.negative)if(test.mustNotContainSkill&&trigger.test(test.prompt))failures.push("negative "+test.id+": false-positive trigger");
for(const term of cases.requiredConcepts??[])if(!corpus.includes(term.toLowerCase()))failures.push("corpus missing concept "+term);
console.log("responsive-ui-engineer: "+cases.positive.length+" positive, "+cases.negative.length+" negative, "+(cases.requiredConcepts??[]).length+" concept checks");
if(failures.length){console.error(failures.map(e=>"- "+e).join("\n"));process.exitCode=1;}else console.log("Responsive UI Engineer evaluation fixtures passed (heuristics only).");
