import {afterEach,describe,expect,it,vi} from "vitest";
import {profilePath,profileRequest,streamProfileArchive} from "./profile-request";

const auth=vi.hoisted(()=>({token:""}));
vi.mock("@/lib/supabase/client",()=>({supabaseBrowser:()=>({auth:{getSession:async()=>({data:{session:auth.token?{access_token:auth.token}:null}})}})}));

afterEach(()=>vi.unstubAllGlobals());
describe("Profile identity warmup",()=>{
 it("coalesces desktop and touch intent with navigation, and isolates sessions",async()=>{
  const http=vi.fn(async()=>Response.json({profile:{display_name:auth.token}}));
  vi.stubGlobal("fetch",http);
  const path=profilePath("me")+"?section=identity";
  auth.token="session-one";
  const [,result]=await Promise.all([profileRequest(path,"GET",undefined,true),profileRequest(path)]);
  expect(result).toEqual({profile:{display_name:"session-one"}});
  expect(http).toHaveBeenCalledTimes(1);
  auth.token="session-two";
  expect(await profileRequest(path)).toEqual({profile:{display_name:"session-two"}});
  expect(http).toHaveBeenCalledTimes(2);
  auth.token="";
  await profileRequest(path,"GET",undefined,true);
  expect(http).toHaveBeenCalledTimes(2);
 });
});

describe("Progressive publication stream",()=>{
 it("reveals publications while the roadmap remains in flight",async()=>{
  const encoder=new TextEncoder();
  let controller!:ReadableStreamDefaultController<Uint8Array>;
  const body=new ReadableStream<Uint8Array>({start(stream){controller=stream;}});
  vi.stubGlobal("fetch",vi.fn(async()=>new Response(body)));
  const signal=new AbortController().signal;
  const onEvent=vi.fn();
  const finished=streamProfileArchive("autor",signal,onEvent);
  controller.enqueue(encoder.encode('{"type":"publi'));
  controller.enqueue(encoder.encode('cations","publications":[]}\n'));
  await vi.waitFor(()=>expect(onEvent).toHaveBeenCalledExactlyOnceWith({type:"publications",publications:[]}));
  controller.enqueue(encoder.encode('{"type":"roadmap","roadmap":[]}\n'));
  controller.close();
  await finished;
  expect(onEvent).toHaveBeenNthCalledWith(2,{type:"roadmap",roadmap:[]});
 });
});
