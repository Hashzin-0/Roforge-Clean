import {spawnSync} from "node:child_process";
import {build} from "esbuild";

const {outputFiles}=await build({
 entryPoints:["scripts/catalog/generate-carousels.ts"],
 bundle:true,write:false,platform:"node",format:"cjs",packages:"external",
 tsconfig:"tsconfig.json",
});
const result=spawnSync(process.execPath,["--input-type=commonjs","-"],{
 input:outputFiles[0].text,stdio:["pipe","inherit","inherit"],
});
if(result.error)throw result.error;
process.exitCode=result.status??1;
