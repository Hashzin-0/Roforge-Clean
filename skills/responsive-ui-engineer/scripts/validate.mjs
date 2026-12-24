#!/usr/bin/env node
import { access, readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const required=[
 "SKILL.md","manifest.json","CHANGELOG.md","SOURCES.md","checklist.md",
 "references/responsive-principles.md","references/layout-primitives.md",
 "references/stylequery-and-styling.md","references/safe-areas-and-screen-containers.md",
 "references/input-and-accessibility.md","references/testing-and-device-matrix.md",
 "references/libraries-assets-inspiration.md","examples/README.md",
 "examples/adaptive-hud.md","examples/responsive-collection-grid.md",
 "examples/adaptive-settings-panel.md","evals/README.md","evals/cases.json",
 "scripts/validate.mjs","scripts/evaluate.mjs"
];
const errors=[];
for(const p of required){try{await access(join(root,p));}catch{errors.push("missing "+p);}}
let manifest,cases,skill;
try{manifest=JSON.parse(await readFile(join(root,"manifest.json"),"utf8"));}catch{errors.push("invalid manifest.json");}
try{cases=JSON.parse(await readFile(join(root,"evals/cases.json"),"utf8"));}catch{errors.push("invalid evals/cases.json");}
try{skill=await readFile(join(root,"SKILL.md"),"utf8");}catch{}
if(manifest){
 for(const k of ["schemaVersion","name","displayName","version","description","entrypoint","license","compatibility","tags","references","evaluation","validation"])if(!(k in manifest))errors.push("manifest missing "+k);
 if(manifest.name!=="responsive-ui-engineer")errors.push("manifest name mismatch");
 for(const p of [manifest.entrypoint,...(manifest.references??[]),manifest.evaluation?.cases,manifest.evaluation?.runner,manifest.validation?.runner]){
  if(!p)continue;try{await access(resolve(root,p));}catch{errors.push("manifest path missing "+p);}
 }
}
if(skill&&(!skill.startsWith("---\n")||!/^name:\s*responsive-ui-engineer\s*$/m.test(skill)))errors.push("SKILL.md frontmatter mismatch");
if(cases&&(!Array.isArray(cases.positive)||!cases.positive.length||!Array.isArray(cases.negative)||!cases.negative.length||!cases.requiredConcepts?.length))errors.push("evaluation fixtures incomplete");
if(errors.length){console.error(errors.map(e=>"- "+e).join("\n"));process.exitCode=1;}else console.log("Responsive UI Engineer package validation passed.");
