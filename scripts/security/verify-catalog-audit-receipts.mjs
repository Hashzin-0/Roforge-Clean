import {createHash} from "node:crypto";
import {readFileSync,readdirSync,lstatSync} from "node:fs";
import {join} from "node:path";

const digest=data=>createHash("sha256").update(data).digest("hex");
const production=JSON.parse(readFileSync("skills/external/roblox-production.json","utf8"));
const assets=JSON.parse(readFileSync("assets/catalog.json","utf8"));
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
 const match=/^catalog:(skill|agent|diretriz|asset):([a-z0-9-]+)$/.exec(key);
 const fail=()=>{throw new Error("Evidência incompleta ou desatualizada para "+key+"; remover o selo ou reauditar.");};
 if(!match||row.antivirus!=="clean"||row.engine!=="clamav+yara")fail();
 const [,kind,slug]=match;
 if(kind==="asset"){
  const matching=assets.filter(record=>record.slug===slug);
  if(matching.length!==1||row.scope!=="asset-file"||row.root!=="public"||row.review!=="supported-format-clean")fail();
  const item=matching[0],source=item.downloadUrl;
  if(typeof source!=="string"||!/^[\/]assets[\/]files[\/][A-Za-z0-9_-][A-Za-z0-9_./-]+\.(png|rbxmx)$/.test(source)||
     source.split("/").some(part=>part===".."||part===".")||item.downloadParts?.length||item.remote)fail();
  const name=source.slice(1),profile=source.endsWith(".png")?"png-static-allowlist-v1":"rbxmx-animation-allowlist-v1";
  if(row.profile!==profile||Object.keys(row.files).length!==1||!row.files[name])fail();
  const path=join("public",name);
  // Refuse links, even if the linked bytes currently happen to match.
  let current="public";
  for(const part of name.split("/")){current=join(current,part);if(lstatSync(current).isSymbolicLink())fail();}
  if(!lstatSync(path).isFile()||digest(readFileSync(path))!==row.files[name])fail();
  continue;
 }
 if(row.review!=="no-static-indicators")fail();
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
