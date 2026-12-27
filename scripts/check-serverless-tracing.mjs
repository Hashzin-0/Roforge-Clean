import {readFileSync,existsSync,statSync} from "node:fs";
import {join,dirname} from "node:path";
import {strict as assert} from "node:assert";
const root=process.cwd();
const required={
 // Category indexes are query tabs on /catalogo, not standalone pages.
 "vaults/catalog.json": ["/catalogo/page","/catalogo/vault/[slug]/page","/api/[...path]/route"],
 "assets/catalog.json": ["/catalogo/page","/catalogo/assets/[category]/[slug]/page","/api/[...path]/route"],
 "assets/member-exact/iconmind-cd-duotone-bold.svg": ["/api/[...path]/route"],
};
const server=join(root,".next/server/app");
const normalize=path=>path.split("/").filter(Boolean).join("/");
const failures=[];
// Vercel caches prerendered fallback bodies with a 20 MB limit.
const prerenderManifest=join(root,".next/prerender-manifest.json");
assert(existsSync(prerenderManifest),"Missing prerender manifest");
const prerender=JSON.parse(readFileSync(prerenderManifest,"utf8"));
if(prerender.routes?.["/catalogo"]){
 const html=join(server,"catalogo.html");
 if(!existsSync(html))failures.push("Missing prerendered /catalogo HTML");
 for(const file of [html,join(server,"catalogo.rsc")]){
  if(existsSync(file)&&statSync(file).size>=20_000_000)
   failures.push("/catalogo fallback exceeds 20 MB: "+file+" ("+statSync(file).size+" bytes)");
 }
}
// All public API namespaces are served by exactly one dispatcher; MCP is isolated.
const {readdirSync}=await import("node:fs");
const {relative}=await import("node:path");
function routes(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
 const file=join(dir,entry.name);
 return entry.isDirectory()?routes(file):entry.name==="route.ts"?[relative(join(root,"src/app/api"),file)]:[];
});}
const physical=routes(join(root,"src/app/api")).sort();
if(JSON.stringify(physical)!==JSON.stringify(["[...path]/route.ts","mcp/route.ts"].sort()))failures.push("Unexpected physical API entrypoints: "+physical.join(", "));
for(const [file,routes] of Object.entries(required)){
 assert(existsSync(join(root,file)), "Missing source: "+file);
 for(const route of routes){
  const nft=join(server,normalize(route)+".js.nft.json");
  if(!existsSync(nft)){failures.push("Missing trace "+nft);continue;}
  const trace=JSON.parse(readFileSync(nft,"utf8"));
  const located=(trace.files??[]).map(relative=>join(dirname(nft),relative));
  const found=located.some(path=>path===join(root,file));
  if(!found)failures.push(route+" does not trace "+file);
 }
}
if(failures.length){for(const issue of failures)console.error(issue);process.exitCode=1;}
else console.log("Serverless tracing: canonical API dispatcher includes required catalogs; MCP isolated.");

