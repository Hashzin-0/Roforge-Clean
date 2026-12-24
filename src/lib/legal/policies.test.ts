import {describe,it,expect} from "vitest";
import {POLICIES,getPolicy,LEGAL_VERSION} from "./policies";
describe("Legal policies and LGPD controls",()=>{
 it("includes exactly the required ten policies",()=>{
  expect(POLICIES.map(p=>p.slug)).toEqual(expect.arrayContaining(["termos","privacidade","cookies","comunidade","moderacao","seguranca","penalidades","direitos-autorais","dados","transparencia"]));
  expect(POLICIES).toHaveLength(10);
  expect(LEGAL_VERSION).toBe("2026-12-15");
 });
 it("informs actual personal data processing and does not pretend immunity from law",()=>{
  const privacy=getPolicy("privacidade");
  const text=privacy?.sections.flatMap(x=>x.paragraphs).join(" ").toLowerCase()??"";
  expect(text).toContain("dados pessoais");
  expect(text).toContain("exclusão");
  expect(text).toContain("lgpd");
  const terms=getPolicy("termos")?.sections.flatMap(x=>x.paragraphs).join(" ").toLowerCase()??"";
  expect(terms).toContain("autoridades policiais");
  expect(terms).toContain("poder judiciário");
  expect(terms).toContain("não excluem responsabilidades");
 });
});
