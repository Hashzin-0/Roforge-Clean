import {cache} from "react";
import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {parse} from "yaml";
import {apiRouteVersion,makeApiContract} from "@/lib/api-contract-model";
import {ApiContractWorkbench} from "./api-contract-workbench";

const versions=new Set(["v0","v0.5","v1","v2","v2.2","v2.5","v2.7","v3","v3.5"]);
const load=cache(async(version:string)=>parse(await readFile(join(process.cwd(),"docs/api",version+".yaml"),"utf8")) as unknown);
export async function ApiOperation({method,endpoint}:{method:string;endpoint:string}){
 const version=apiRouteVersion(endpoint);
 if(!versions.has(version))return null;
 let path=endpoint;
 if(/^https?:\/\//.test(path))path=new URL(path).pathname;
 path=path.replace("/api/"+version,"").split("?")[0]||"/";
 const contract=makeApiContract(await load(version),path,method,endpoint,version);
 return contract?<ApiContractWorkbench contract={contract}/>:null;
}
