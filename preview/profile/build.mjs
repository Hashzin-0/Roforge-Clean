import {build} from "esbuild";
import {mkdir,copyFile} from "node:fs/promises";
import {resolve} from "node:path";
const root=process.cwd(),out=resolve(root,"preview/profile/dist");
await mkdir(out,{recursive:true});
const mocks=resolve(root,"preview/profile/mocks.tsx");
await build({
 entryPoints:["preview/profile/entry.tsx"],bundle:true,outdir:out,format:"iife",
 jsx:"automatic",define:{"process.env.NODE_ENV":'"production"'},
 tsconfig:"tsconfig.json",
 plugins:[{name:"profile-preview",setup(plugin){
  plugin.onResolve({filter:/^(next\/(link|image|navigation)|@\/lib\/supabase\/(client|use-auth)|@\/components\/(community\/community-social-ui|security\/(security-center-ui|privacy-dashboard)|catalog\/wishlist-list|profile\/visual-settings))$/},args=>({path:args.path,namespace:"preview-mock"}));
  plugin.onLoad({filter:/.*/,namespace:"preview-mock"},args=>({
   contents:`export * from ${JSON.stringify(mocks)}; export {${args.path==="next/image"?"Image":"Link"} as default} from ${JSON.stringify(mocks)};`,
   loader:"tsx",resolveDir:root
  }));
 }}]
});
await copyFile("preview/profile/index.html",resolve(out,"index.html"));
await copyFile("src/app/globals.css",resolve(out,"globals.css"));
await copyFile("src/app/catalog-showcase.css",resolve(out,"catalog-showcase.css"));
await copyFile("src/app/cinema.css",resolve(out,"cinema.css"));
await copyFile("src/app/profile-cinema.css",resolve(out,"profile-cinema.css"));
await copyFile("src/app/community.css",resolve(out,"community.css"));
console.log(out);
