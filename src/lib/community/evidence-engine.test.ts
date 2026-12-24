import {describe,it,expect} from "vitest";
import {assessEvidencePair} from "./evidence-engine";
const media=(content:string)=>({mediaType:"image/png",content:Buffer.from(content).toString("base64")});
describe("Roforge Evidence Engine deterministic precheck",()=>{
 it("flags identical before/after evidence instead of endorsing it",()=>{
  const result=assessEvidencePair(media("same"),media("same"));
  expect(result.decision).toBe("insufficient_evidence");
  expect(result.signals).toContain("BEFORE_AFTER_IDENTICAL");
  expect(result.verification.actual_usage).toBe("unverified");
  expect(result.verification.human_review_required).toBe(true);
 });
 it("keeps distinct evidence pending without claiming skill usage",()=>{
  const result=assessEvidencePair(media("before"),media("after"));
  expect(result.decision).toBe("manual_review");
  expect(result.files.before.sha256).not.toBe(result.files.after.sha256);
  expect(result.verification.skill_presence).toBe("unverified");
  expect(result.verification.causal_attribution).toBe("unverified");
 });
});

describe("Gemini advisory review",()=>{
 it("does not infer verified usage when a model is unavailable",async()=>{
  const {analyzeEvidenceWithGemini}=await import("./evidence-engine");
  const previous=process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try{
   const result=await analyzeEvidenceWithGemini(media("a"),media("b"),{title:"Demo",task:"Visualizar interface"});
   expect(result.status).toBe("unavailable");
   expect(result.human_review_required).toBe(true);
  }finally{if(previous!==undefined)process.env.GEMINI_API_KEY=previous;}
 });
});
