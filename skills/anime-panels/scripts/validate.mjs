#!/usr/bin/env node
import { readFile, readdir } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root=resolve(dirname(fileURLToPath(import.meta.url)),".."),errors=[];
const required=["SKILL.md","manifest.json","CHANGELOG.md","SOURCES.md","checklist.md","references/visual-language.md","references/roblox-implementation.md","references/panel-recipes.md","references/reference-library.md","examples/README.md","examples/rewards-panel.md","examples/stats-panel.md","evals/README.md","evals/cases.json","scripts/evaluate.mjs"];
for(const p of required){try{await readFile(join(root,p),"utf8");}catch{errors.push("Missing required file: "+p);}}
let manifest,cases,skill;
try{manifest=JSON.parse(await readFile(join(root,"manifest.json"),"utf8"));}catch{errors.push("manifest.json invalid JSON");}
try{cases=JSON.parse(await readFile(join(root,"evals/cases.json"),"utf8"));}catch{errors.push("evals/cases.json invalid JSON");}
try{skill=await readFile(join(root,"SKILL.md"),"utf8");}catch{}
if(manifest){for(const k of ["schemaVersion","name","displayName","version","description","entrypoint","license","compatibility","tags","references","evaluation","validation"])if(!(k in manifest))errors.push("manifest missing "+k);if(manifest.name!=="anime-panels")errors.push("manifest name mismatch");for(const p of [manifest.entrypoint,...(manifest.references??[]),manifest.evaluation?.cases,manifest.evaluation?.runner,manifest.validation?.runner]){if(!p)continue;try{await readFile(join(root,p));}catch{errors.push("manifest path missing: "+p);}}}
if(skill&&(!skill.startsWith("---\n")||!/^name:\s*anime-panels\s*$/m.test(skill)))errors.push("SKILL.md frontmatter invalid");
if(cases&&(!Array.isArray(cases.positive)||!Array.isArray(cases.negative)||!cases.positive.length||!cases.negative.length))errors.push("eval suite requires positive and negative arrays");
async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())await walk(p);else if(e.name.endsWith(".md")){const body=await readFile(p,"utf8");for(const m of body.matchAll(/\]\(([^)]+)\)/g)){const target=m[1].split("#")[0];if(!target||/^[a-z]+:\/\//i.test(target)||target.startsWith("mailto:"))continue;const resolved=resolve(dir,target);if(!resolved.startsWith(root)){errors.push("link escapes skill: "+relative(root,p)+" -> "+target);continue;}try{await readFile(resolved);}catch{errors.push("broken link: "+relative(root,p)+" -> "+target);}}}}}
await walk(root);
if(errors.length){console.error(errors.map(x=>"- "+x).join("\n"));process.exitCode=1;}else console.log("Anime Panels package: structure and local links valid");
