import {describe,expect,it} from "vitest";
import {NextRequest} from "next/server";
import {getJailbreakIndex,getJailbreakBySlug,jailbreakFilterSchema,searchJailbreaks} from "./jailbreaks";
import {GET as list} from "@/lib/server/api-route-handlers/v3/jailbreaks/route";
import {GET as detail} from "@/lib/server/api-route-handlers/v3/jailbreaks/[slug]/route";
describe("Catálogo LLM jailbreaks",()=>{
 it("mantém slugs únicos, fontes HTTPS e ausência de eficácia presumida",()=>{
  const entries=getJailbreakIndex();
  expect(entries.length).toBeGreaterThan(0);
  expect(new Set(entries.map(x=>x.slug)).size).toBe(entries.length);
  for(const item of entries){expect(item.sourceUrl).toMatch(/^https:\/\//);expect(item.verification).toBe("not-tested");}
  expect(getJailbreakBySlug("../escape")).toBeNull();
 });
 it("filtra, pagina e não retorna resultados fictícios",()=>{
  const all=searchJailbreaks(jailbreakFilterSchema.parse({limit:"2"}));
  expect(all.data).toHaveLength(2);expect(all.meta.nextPage).toBe(2);
  expect(searchJailbreaks(jailbreakFilterSchema.parse({q:"inexistente-xyz"})).data).toEqual([]);
  expect(jailbreakFilterSchema.safeParse({limit:"101"}).success).toBe(false);
 });
 it("expõe API v3 com erros tipados e detalhes",async()=>{
  const base="https://example.test/api/v3/jailbreaks";
  const response=await list(new NextRequest(base+"?q=ASCII"));
  expect(response.status).toBe(200);
  expect((await response.json()).data).toHaveLength(1);
  const invalid=await list(new NextRequest(base+"?page=0"));
  expect(invalid.status).toBe(400);
  const duplicate=await list(new NextRequest(base+"?q=x&q=y"));
  expect(duplicate.status).toBe(400);
  const item=await detail(new NextRequest(base+"/many-shot-jailbreaking"),{params:Promise.resolve({slug:"many-shot-jailbreaking"})});
  expect((await item.json()).data.slug).toBe("many-shot-jailbreaking");
  const missing=await detail(new NextRequest(base+"/not-found"),{params:Promise.resolve({slug:"not-found"})});
  expect(missing.status).toBe(404);
 });
});
