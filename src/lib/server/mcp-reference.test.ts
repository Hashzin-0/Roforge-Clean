import {describe,expect,it} from "vitest";
import {NextRequest} from "next/server";
import {MCP_TOOLS_RESOURCE} from "../mcp-reference-types";
import {getMcpToolReference,handleMcpPost,toolDefinitions} from "./mcp-server";

function rpc(method:string,params:unknown={}){
 return handleMcpPost(new NextRequest("https://roforge.example/api/mcp",{
  method:"POST",headers:{"content-type":"application/json",accept:"application/json"},
  body:JSON.stringify({jsonrpc:"2.0",id:1,method,params})
 }));
}

describe("referência compartilhada do MCP",()=>{
 it("documenta uma vez cada ferramenta real e reutiliza os schemas publicados",()=>{
  const reference=getMcpToolReference();
  expect(reference.tools).toHaveLength(toolDefinitions.length);
  expect(new Set(reference.tools.map(t=>t.name)).size).toBe(toolDefinitions.length);
  for(const tool of toolDefinitions){
   const doc=reference.tools.find(t=>t.name===tool.name);
   expect(doc?.inputSchema).toBe(tool.inputSchema);
   expect(doc?.access).toBeTruthy();expect(doc?.success).toBeTruthy();
   expect(doc?.errors).toContain("INTERNAL_ERROR");
  }
  expect(reference.tools.filter(t=>t.group==="Comunidade e conta")).toHaveLength(90);
  expect(reference.tools.find(t=>t.name==="game_editor")?.errors).toContain("NOT_RELEASED");
  expect(reference.capabilities.map(c=>c.id)).toContain("ui.validate.2d");
 });
 it("expõe e lê a referência JSON pelo protocolo sem chamar ferramentas",async()=>{
  const list=await (await rpc("resources/list")).json();
  expect(list.result.resources).toContainEqual(expect.objectContaining({uri:MCP_TOOLS_RESOURCE,mimeType:"application/json"}));
  const res=await rpc("resources/read",{uri:MCP_TOOLS_RESOURCE});
  expect(res.status).toBe(200);
  const {result}=await res.json();
  expect(result.contents[0].mimeType).toBe("application/json");
  expect(JSON.parse(result.contents[0].text)).toEqual(getMcpToolReference());
  const raw=await (await rpc("tools/list")).json();
  expect(raw.result.tools.map((t:{name:string})=>t.name)).toEqual(getMcpToolReference().tools.map(t=>t.name));
 });
 it("distingue uma falha real do tool de uma falha de autenticação do protocolo",async()=>{
  const d=await (await rpc("tools/call",{name:"discover",arguments:{domain:"unknown"}})).json();
  expect(d.result.isError).toBe(true);
  expect(JSON.parse(d.result.content[0].text)).toEqual({error:"INVALID_DOMAIN"});
  const auth=await rpc("tools/call",{name:"studio_pair",arguments:{}});
  expect(auth.status).toBe(401);
  expect((await auth.json()).error.code).toBe(-32001);
 });
});
