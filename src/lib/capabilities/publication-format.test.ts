import {describe,expect,it} from "vitest";
import {checkPublicationFormat,endpointFile,publicEndpoint} from "./publication-format";
import {reviewDisposition} from "./publication-audit";
import {SubmissionInput,VersionUploadInput} from "../community/schema";

describe("publication formats",()=>{
 const f=(path:string,content:string)=>[{path,content}];
 it("accepts supported IDE headers and rejects mismatched types",()=>{
  const skill=f("SKILL.md","---\nname: ui\ndescription: UI design\n---\n# UI");
  expect(checkPublicationFormat("skill",skill).ok).toBe(true);
  expect(checkPublicationFormat("api",skill).ok).toBe(false);
  expect(checkPublicationFormat("agent",f("review.agent.md","---\ndescription: Review\n---\nReview code")).ok).toBe(true);
  expect(checkPublicationFormat("skill",f("SKILL.md","---\nname: [bad\ndescription: x\n---")).ok).toBe(false);
 });
 it("accepts MCP URL without a user file",()=>{
  const url="https://example.com/mcp";
  expect(publicEndpoint(url)).toBe(true);
  for(const bad of ["http://example.com","https://127.0.0.1","https://localhost","https://user:pass@example.com"])
   expect(publicEndpoint(bad)).toBe(false);
  expect(checkPublicationFormat("mcp",[endpointFile(url)]).ok).toBe(true);
  expect(SubmissionInput.safeParse({kind:"mcp",title:"Test",description:"Test server endpoint",endpoint_url:url}).success).toBe(true);
  expect(SubmissionInput.safeParse({kind:"skill",title:"Test",description:"Test skill endpoint",endpoint_url:url}).success).toBe(false);
  expect(VersionUploadInput.safeParse({submission_id:"d4b80bf8-9152-47ec-ad7f-a4ff35a7b722",version:"2",changelog:"Updated server",endpoint_url:url}).success).toBe(true);
 });
 it("checks API, plugin and asset headers",()=>{
  expect(checkPublicationFormat("api",f("api.json",'{"openapi":"3.1.0","info":{},"paths":{}}')).ok).toBe(true);
  expect(checkPublicationFormat("plugin",f("plugin.json",'{"name":"test","version":"1"}')).ok).toBe(true);
  expect(checkPublicationFormat("asset",[{path:"fake.png",content:Buffer.from("not png").toString("base64"),encoding:"base64"}]).ok).toBe(false);
 });
 it("does not freeze publishing for an unsupported header alone",()=>{
  expect(reviewDisposition([{code:"PUBLICATION_HEADER_UNSUPPORTED"}])).toEqual({hold:false,lock:false});
  expect(reviewDisposition([{code:"PROMPT_INJECTION_OR_EXFILTRATION"}])).toEqual({hold:false,lock:false});
  expect(reviewDisposition([{code:"PROMPT_INJECTION_OR_EXFILTRATION"},{code:"INSTRUCTION_EXFILTRATION"}])).toEqual({hold:true,lock:false});
  expect(reviewDisposition([{code:"MALWARE_DETECTED"}])).toEqual({hold:true,lock:true});
 });
});
