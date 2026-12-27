import {createHash} from "node:crypto";
import {readFileSync,readdirSync,lstatSync} from "node:fs";
import {join} from "node:path";

const digest=data=>createHash("sha256").update(data).digest("hex");
const production=JSON.parse(readFileSync("skills/external/roblox-production.json","utf8"));
const entries=JSON.parse(readFileSync("src/lib/data/catalog-audit-receipts.json","utf8"));
function list(root,prefix=""){
 return readdirSync(join(root,prefix),{withFileTypes:true}).flatMap(entry=>{
  const path=prefix?prefix+"/"+entry.name:entry.name;
  if(entry.isDirectory())return list(root,path);
  if(!entry.isFile())throw new Error("Entrada não auditada: "+path);
  return [path];
 }).sort();
}
for(const [key,row] of Object.entries(entries)){
 const match=/^catalog:(skill|agent|diretriz):([a-z0-9-]+)$/.exec(key);
 const fail=()=>{throw new Error("Evidência incompleta ou desatualizada para "+key+"; remover o selo ou reauditar.");};
 if(!match||row.review!=="no-static-indicators"||row.antivirus!=="clean"||row.engine!=="clamav+yara")fail();
 const [,kind,slug]=match;
 const directive=kind==="diretriz";
 const productionRoot="skills/external/roblox-production/"+slug;
 const bundledProduction=kind==="skill"&&row.root===productionRoot;
 if(bundledProduction&&production.filter(record=>record.slug===slug&&record.kind===kind).length!==1)fail();
 const root=directive?"directives":kind==="agent"?"skills/agents-native/"+slug:bundledProduction?productionRoot:"skills/"+slug;
 if(row.root!==root||row.scope!==(directive?"directive":"tree"))fail();
 const names=Object.keys(row.files).sort();
 const required=directive?[slug+".md"]:list(root);
 if(!names.length||JSON.stringify(required)!==JSON.stringify(names))fail();
 for(const name of required){
  const file=join(root,name);
  if(!lstatSync(file).isFile())fail();
  const bytes=readFileSync(file);
  if(digest(bytes)!==row.files[name])fail();
  if(directive&&digest(bytes.toString("utf8").replace(/\r\n/g,"\n").trimEnd()+"\n")!==row.deliverySha256)fail();
 }
}
console.log(`${Object.keys(entries).length} comprovantes do catálogo conferidos.`);
