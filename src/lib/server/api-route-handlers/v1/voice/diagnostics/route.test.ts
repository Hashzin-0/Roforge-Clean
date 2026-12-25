import {afterEach,describe,expect,it,vi} from "vitest";
import {NextRequest} from "next/server";
import {POST} from "./route";

const auth=vi.hoisted(()=>({ok:true}));
vi.mock("@/lib/server/community-phase4-core",()=>({actorFrom:async()=>auth.ok?{id:"fixture-user-never-logged"}:null}));
afterEach(()=>{auth.ok=true;vi.restoreAllMocks();});

const headers={"Content-Type":"application/json",Origin:"https://roforge.example",Host:"roforge.example"};
const event={tool:"navigate_roforge",code:"ACCESS_DENIED",httpStatus:403,elapsedMs:400};
const request=(body:unknown,override:Record<string,string>={})=>new NextRequest("https://roforge.example/api/v1/voice/diagnostics",{
 method:"POST",headers:{...headers,...override},body:JSON.stringify(body)
});

describe("Voice Runtime diagnostics",()=>{
 it("accepts only an authenticated, same-origin structured event",async()=>{
  expect((await POST(request(event,{Origin:"https://not-roforge.example"}))).status).toBe(403);
  auth.ok=false;expect((await POST(request(event))).status).toBe(401);
  auth.ok=true;expect((await POST(request({...event,transcript:"should be rejected"}))).status).toBe(400);
 });
 it("writes diagnostics without user ids, payloads or raw errors",async()=>{
  const warn=vi.spyOn(console,"warn").mockImplementation(()=>{});
  expect((await POST(request(event))).status).toBe(204);
  expect(warn).toHaveBeenCalledExactlyOnceWith(JSON.stringify({event:"roforge_voice_tool_failure",...event}));
 });
});
