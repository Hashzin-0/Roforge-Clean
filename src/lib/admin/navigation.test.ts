import {describe,expect,it} from "vitest";
import {adminHref,adminTab,adminTarget,canAccessAdminTab,visibleAdminTabs} from "./navigation";

describe("rota única do admin",()=>{
 it("normaliza a visão inicial, mas recusa parâmetros ambíguos e chaves desconhecidas",()=>{
  expect(adminTab(undefined)).toBe("overview");
  expect(adminTab("training")).toBe("training");
  for(const value of ["", "__proto__", "constructor", "../training", "TRAINING", ["reviews","training"]])
   expect(adminTab(value)).toBeNull();
 });
 it("mantém a hierarquia de acesso nas abas",()=>{
  expect(visibleAdminTabs("reviewer").map(([tab])=>tab)).toEqual(["overview","submissions","reviews","versions"]);
  expect(canAccessAdminTab("moderator","bans")).toBe(true);
  expect(canAccessAdminTab("moderator","training")).toBe(false);
  expect(canAccessAdminTab("admin","training")).toBe(true);
  expect(canAccessAdminTab("owner","privacy")).toBe(true);
 });
 it("preserva só o alvo de banimento válido e nunca cria um caminho fora do admin",()=>{
  const target="4c900402-2230-4a0e-985d-bc13bba9e8b3";
  expect(adminHref("overview")).toBe("/admin?tab=overview");
  expect(adminHref("bans",target)).toBe(`/admin?tab=bans&user=${target}`);
  expect(adminHref("training",target)).toBe("/admin?tab=training");
  expect(adminHref("bans","&tab=training")).toBe("/admin?tab=bans");
  expect(adminTarget([target,target])).toBeUndefined();
 });
});
