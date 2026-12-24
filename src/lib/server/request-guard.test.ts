import {afterEach,describe,expect,it,vi} from "vitest";
import {containsUnscannedImage,readBoundedJson,getRateLimitKey} from "./request-guard";
afterEach(()=>vi.unstubAllEnvs());
describe("readBoundedJson",()=>{
 it("rejects non JSON content types",async()=>{const r=await readBoundedJson(new Request("https://test.invalid",{method:"POST",headers:{"Content-Type":"text/plain"},body:"{}"}),100);expect(!r.ok&&r.response.status).toBe(415);});
 it("enforces actual byte limits without Content-Length",async()=>{const r=await readBoundedJson(new Request("https://test.invalid",{method:"POST",headers:{"Content-Type":"application/json"},body:'{"long":"123456789"}'}),5);expect(!r.ok&&r.response.status).toBe(413);});
 it("rejects malformed JSON",async()=>{const r=await readBoundedJson(new Request("https://test.invalid",{method:"POST",headers:{"Content-Type":"application/json"},body:"{"}),100);expect(!r.ok&&r.response.status).toBe(400);});
 it("returns parsed JSON as unknown data",async()=>{const r=await readBoundedJson(new Request("https://test.invalid",{method:"POST",headers:{"Content-Type":"application/json"},body:'{"ok":true}'}),100);expect(r).toEqual({ok:true,data:{ok:true}});});
});
describe("anonymous rate-limit identity",()=>{
 it("does not trust spoofed IP headers outside Vercel",()=>{
  vi.stubEnv("VERCEL","");
  expect(getRateLimitKey(new Request("https://test.invalid",{headers:{"x-real-ip":"1.2.3.4","x-forwarded-for":"1.2.3.4"}}))).toBe("unknown");
 });
 it("uses the Vercel-managed forwarding header",()=>{
  vi.stubEnv("VERCEL","1");
  expect(getRateLimitKey(new Request("https://test.invalid",{headers:{"x-vercel-forwarded-for":"198.51.100.7"}}))).toBe("198.51.100.7");
 });
});
describe("containsUnscannedImage",()=>{
 it("detects nested image payloads and leaves text-only documents unchanged",()=>{
  expect(containsUnscannedImage({root:{children:[{editorData:{uploadedImage:{dataUrl:"data:image/png;base64,..."} }}]}})).toBe(true);
  expect(containsUnscannedImage({root:{children:[{editorData:{vectorShape:{kind:"polygon"}}}]}})).toBe(false);
 });
});
