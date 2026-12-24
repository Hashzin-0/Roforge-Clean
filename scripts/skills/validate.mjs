#!/usr/bin/env node
import { readFile, readdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const skillsRoot = join(repoRoot, "skills");
const packages = [
 {name:"anime-panels",required:["SKILL.md","manifest.json","CHANGELOG.md","SOURCES.md","checklist.md","references/visual-language.md","references/roblox-implementation.md","references/panel-recipes.md","references/reference-library.md","examples/README.md","examples/rewards-panel.md","examples/stats-panel.md","evals/README.md","evals/cases.json","scripts/validate.mjs","scripts/evaluate.mjs"]},
 {name:"anime-ui-systems",required:["SKILL.md","manifest.json","CHANGELOG.md","SOURCES.md","checklist.md","references/system-architecture.md","references/visual-language.md","references/roblox-implementation.md","references/asset-research.md","references/screen-patterns.md","examples/README.md","examples/adventure-hud.md","examples/collection-system.md","examples/shop-progression-suite.md","evals/README.md","evals/cases.json","scripts/validate.mjs","scripts/evaluate.mjs"]},
 {name:"3d-interactive-ui",required:["SKILL.md","manifest.json","CHANGELOG.md","SOURCES.md","checklist.md","references/container-selection.md","references/spatial-composition.md","references/interaction-and-input.md","references/viewportframe-workflows.md","references/animation-performance.md","references/security-and-networking.md","references/reference-library.md","examples/README.md","examples/holographic-terminal.md","examples/collection-viewer.md","examples/floating-marker.md","evals/README.md","evals/cases.json","scripts/validate.mjs","scripts/evaluate.mjs"]},
 {name:"ui-motion-engine",required:["SKILL.md","manifest.json","CHANGELOG.md","SOURCES.md","checklist.md","references/motion-principles.md","references/tweenservice-deep-dive.md","references/spring-motion.md","references/orchestration-lifecycle.md","references/accessibility-performance.md","references/studio-workflow-assets.md","examples/README.md","examples/microinteractions.md","examples/menu-transition.md","examples/reward-reveal-sequence.md","evals/README.md","evals/cases.json","scripts/validate.mjs","scripts/evaluate.mjs"]},
 {name:"responsive-ui-engineer",required:["SKILL.md","manifest.json","CHANGELOG.md","SOURCES.md","checklist.md","references/responsive-principles.md","references/layout-primitives.md","references/stylequery-and-styling.md","references/safe-areas-and-screen-containers.md","references/input-and-accessibility.md","references/testing-and-device-matrix.md","references/libraries-assets-inspiration.md","examples/README.md","examples/adaptive-hud.md","examples/responsive-collection-grid.md","examples/adaptive-settings-panel.md","evals/README.md","evals/cases.json","scripts/validate.mjs","scripts/evaluate.mjs"]},
 {name:"game-inventory-architect",required:["SKILL.md","manifest.json","CHANGELOG.md","SOURCES.md","checklist.md","references/domain-model.md","references/persistence-and-session-ownership.md","references/secure-mutations-and-transactions.md","references/creature-collection-and-eggs.md","references/equipment-tools-and-loadouts.md","references/ui-data-contracts-and-performance.md","references/economy-trading-and-monetization.md","references/libraries-assets-and-inspiration.md","examples/README.md","examples/creature-collection-model.md","examples/transactional-consume-equip.md","evals/README.md","evals/cases.json","scripts/validate.mjs","scripts/evaluate.mjs"]},
 {name:"3d-item-creature-viewer",required:["SKILL.md","manifest.json","CHANGELOG.md","SOURCES.md","checklist.md","references/viewer-architecture.md","references/viewportframe-worldmodel.md","references/camera-framing-orbit-input.md","references/rigs-animation-materials.md","references/lifecycle-performance.md","references/asset-pipeline-and-compatibility.md","references/libraries-assets-and-inspiration.md","examples/README.md","examples/creature-inspection-viewer.md","examples/item-equipment-preview.md","examples/collection-card-strategy.md","evals/README.md","evals/cases.json","scripts/validate.mjs","scripts/evaluate.mjs"]},
 {name:"ui-reverse-engineering",required:["SKILL.md","manifest.json","CHANGELOG.md","SOURCES.md","checklist.md","references/reconstruction-workflow.md","references/measurement-and-coordinate-model.md","references/hierarchy-and-layout-inference.md","references/roblox-rendering-mapping.md","references/typography-color-and-assets.md","references/visual-validation-and-diagnostics.md","references/tools-and-inspiration.md","examples/README.md","examples/hud-reconstruction.md","examples/shop-card-reconstruction.md","examples/uncertain-reference-reconstruction.md","evals/README.md","evals/cases.json","scripts/validate.mjs","scripts/evaluate.mjs"]},
 {name:"roblox-ui-architecture",required:["SKILL.md","manifest.json","CHANGELOG.md","SOURCES.md","checklist.md","references/architecture-foundations.md","references/layers-navigation-and-routing.md","references/components-and-feature-modules.md","references/state-dataflow-and-network-boundary.md","references/lifecycle-bootstrap-and-cleanup.md","references/framework-selection-and-integration.md","references/testing-accessibility-and-performance.md","references/libraries-tools-and-inspiration.md","examples/README.md","examples/feature-based-ui-system.md","examples/navigation-and-modal-stack.md","examples/imperative-to-modular-migration.md","evals/README.md","evals/cases.json","scripts/validate.mjs","scripts/evaluate.mjs"]},
 {name:"interactive-ui-behavior",required:["SKILL.md","manifest.json","CHANGELOG.md","SOURCES.md","checklist.md","references/button-states-and-activation.md","references/input-routing-and-contexts.md","references/focus-selection-and-navigation.md","references/drag-gesture-and-drop.md","references/async-feedback-and-optimistic-ui.md","references/lifecycle-concurrency-and-safety.md","references/testing-and-accessibility.md","references/libraries-and-inspiration.md","examples/stateful-action-button.md","examples/draggable-slider.md","examples/contextual-menu-and-focus.md","evals/README.md","evals/cases.json","scripts/validate.mjs","scripts/evaluate.mjs"]},
 {name:"game-shop-economy-ui",required:["SKILL.md","manifest.json","CHANGELOG.md","SOURCES.md","checklist.md","references/shop-domain-and-catalog.md","references/marketplace-primitives-and-pricing.md","references/receipts-entitlements-and-reconciliation.md","references/economy-policy-and-transaction-ui.md","references/testing-accessibility-and-assets.md","examples/README.md","examples/storefront-catalog.md","examples/soft-currency-checkout.md","examples/robux-product-purchase.md","evals/README.md","evals/cases.json","scripts/validate.mjs","scripts/evaluate.mjs"]}
];
const errors=[];
for(const pkg of packages){
 const root=join(skillsRoot,pkg.name);
 for(const p of pkg.required){try{await readFile(join(root,p),"utf8");}catch{errors.push(pkg.name+": missing "+p);}}
 let manifest,cases,skill;
 try{manifest=JSON.parse(await readFile(join(root,"manifest.json"),"utf8"));}catch{errors.push(pkg.name+": invalid manifest JSON");}
 try{cases=JSON.parse(await readFile(join(root,"evals/cases.json"),"utf8"));}catch{errors.push(pkg.name+": invalid eval cases JSON");}
 try{skill=await readFile(join(root,"SKILL.md"),"utf8");}catch{}
 if(manifest){
  for(const k of ["schemaVersion","name","displayName","version","description","entrypoint","license","compatibility","tags","references","evaluation","validation"])if(!(k in manifest))errors.push(pkg.name+": manifest missing "+k);
  if(manifest.name!==pkg.name)errors.push(pkg.name+": manifest name mismatch");
  for(const p of [manifest.entrypoint,...(manifest.references??[]),manifest.evaluation?.cases,manifest.evaluation?.runner,manifest.validation?.runner]){
   if(!p)continue;try{await readFile(resolve(root,p),"utf8");}catch{errors.push(pkg.name+": manifest path missing "+p);}
  }
 }
 if(skill&&(!skill.startsWith("---\n")||!new RegExp("^name:\\s*"+pkg.name+"\\s*$","m").test(skill)))errors.push(pkg.name+": SKILL.md frontmatter mismatch");
 if(cases&&(!Array.isArray(cases.positive)||!Array.isArray(cases.negative)||!cases.positive.length||!cases.negative.length))errors.push(pkg.name+": evals require positive and negative cases");
 async function walk(dir){
  for(const entry of await readdir(dir,{withFileTypes:true})){
   const path=join(dir,entry.name);
   if(entry.isDirectory())await walk(path);
   else if(entry.name.endsWith(".md")){
    const body=await readFile(path,"utf8");
    for(const match of body.matchAll(/\]\(([^)]+)\)/g)){
     const target=match[1].split("#")[0];
     if(!target||/^[a-z]+:\/\//i.test(target)||target.startsWith("mailto:"))continue;
     const resolved=resolve(dir,target);
     if(!resolved.startsWith(skillsRoot)){errors.push(pkg.name+": link escapes skills catalog "+path+" -> "+target);continue;}
     try{await readFile(resolved,"utf8");}catch{errors.push(pkg.name+": broken link "+path+" -> "+target);}
    }
   }
  }
 }
 await walk(root);
}
const externalRoot=join(skillsRoot,"external/rbxui-studio");
try{
 const manifest=JSON.parse(await readFile(join(externalRoot,"manifest.json"),"utf8"));
 if(manifest.sourceType!=="external"||manifest.upstream?.author!=="MarkRuiz00"||manifest.upstream?.license!=="MIT")errors.push("RbxUiStudio external manifest attribution/source fields invalid");
 for(const p of [manifest.entrypoint,...(manifest.references??[])])await readFile(join(externalRoot,p),"utf8");
}catch{errors.push("RbxUiStudio external catalog entry invalid or incomplete");}
const luksRoot=join(skillsRoot,"external/luks");
try{
 const manifest=JSON.parse(await readFile(join(luksRoot,"manifest.json"),"utf8"));
 if(manifest.sourceType!=="external"||manifest.upstream?.author!=="Luks"||manifest.upstream?.handle!=="@lksaura")errors.push("Luks external manifest attribution/source fields invalid");
 if(!manifest.upstream?.redistributionStatus?.includes("confirmada pelo usuário"))errors.push("Luks redistribution permission provenance missing");
 if(!Array.isArray(manifest.skills)||manifest.skills.length!==56)errors.push("Luks collection must register exactly 56 skills");
 const ids=new Set();
 const categoryCounts=new Map();
 for(const skill of manifest.skills??[]){
  if(!skill.id||ids.has(skill.id))errors.push("Luks collection contains a missing or duplicate skill id: "+(skill.id??"<missing>"));
  ids.add(skill.id);
  if(!skill.path||!skill.path.startsWith("skills/external/luks/")||!skill.path.endsWith(".md"))errors.push("Luks skill path is invalid: "+(skill.path??"<missing>"));
  else try{await readFile(join(repoRoot,skill.path),"utf8");}catch{errors.push("Luks skill file missing: "+skill.path);}
  if(skill.categoryId)categoryCounts.set(skill.categoryId,(categoryCounts.get(skill.categoryId)??0)+1);
 }
 const expected={"blender-3d":12,"blender-roblox":8,"roblox-studio":11,"texturas-pbr":10,"ui-e-menus":6,"cutscenes-animacoes":4,"programacao-luau":4,"pesquisa-e-investigacao":1};
 for(const [category,count] of Object.entries(expected))if(categoryCounts.get(category)!==count)errors.push("Luks category count mismatch for "+category+": expected "+count+", got "+(categoryCounts.get(category)??0));
}catch{errors.push("Luks external catalog entry invalid or incomplete");}
if(errors.length){console.error(errors.map(x=>"- "+x).join("\n"));process.exitCode=1;}else console.log("Skill catalog validation passed (skill scripts were inspected as files, not executed).");
