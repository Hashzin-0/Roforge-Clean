import {cache} from "react";
import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {parse} from "yaml";
import {z} from "zod";
const operation=z.object({requestBody:z.unknown().optional(),parameters:z.array(z.unknown()).optional(),responses:z.record(z.unknown()).optional(),security:z.array(z.record(z.array(z.string()))).optional()});
const document=z.object({paths:z.record(z.record(z.unknown()))});
const load=cache(async(version:string)=>document.parse(parse(await readFile(join(process.cwd(),"docs/api",version+".yaml"),"utf8"))));
export async function ApiOperation({method,endpoint}:{method:string;endpoint:string}){
 const [,version,path]=endpoint.match(/^\/api\/(v(?:0(?:\.5)?|1(?:\.5)?|2(?:\.[257])?|3(?:\.5)?))(\/[^?]*)?/)??[];
 if(!version)return null;
 const spec=(await load(version)).paths[path||"/"];
 if(!spec)return null;
 const parsed=operation.safeParse(spec[method.toLowerCase()]);
 if(!parsed.success)return null;
 const {parameters,requestBody,responses,security}=parsed.data;
 return <section className="detail-content"><h2>Requisição</h2><code>{method} {endpoint}</code>{security?.length?<p>Autenticação exigida: <code>Authorization: Bearer &lt;token de acesso Supabase&gt;</code>. A operação também exige os privilégios indicados na descrição.</p>:null}
 {Array.isArray(spec.parameters)&&<pre>{JSON.stringify(spec.parameters,null,2)}</pre>}
 {parameters&&<pre>{JSON.stringify(parameters,null,2)}</pre>}
 {requestBody!=null&&<pre>{JSON.stringify(requestBody,null,2)}</pre>}
 {responses&&<><h2>Respostas HTTP</h2>{Object.entries(responses).map(([status,contract])=><details key={status}><summary>HTTP {status}</summary><pre>{JSON.stringify(contract,null,2)}</pre></details>)}</>}
 </section>;
}
