import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
describe("GET /api/v3.5/assets", () => {
  it("lista somente assets cadastrados com licença e fonte", async () => {
    const response = await GET(new NextRequest("http://localhost/api/v3.5/assets?limit=5"));
    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.data.length).toBeGreaterThan(0);
    expect(json.data.length).toBeLessThanOrEqual(5);
    expect(json.data.every((item: { license: string; sourceUrl: string }) => item.license && item.sourceUrl.startsWith("https://"))).toBe(true);
  });
  it("rejeita categorias desconhecidas e parâmetros repetidos", async () => {
    expect((await GET(new NextRequest("http://localhost/api/v3.5/assets?category=unknown"))).status).toBe(400);
    expect((await GET(new NextRequest("http://localhost/api/v3.5/assets?q=x&q=y"))).status).toBe(400);
  });
});

it("permite busca por nome e paginação além de mil páginas",async()=>{
 const get=async(query:string)=>{
  const res=await GET(new NextRequest("http://localhost/api/v3.5/assets?category=icons&limit=30&"+query));
  expect(res.status).toBe(200);
  return res.json();
 };
 const found=await get("q=cd%20duotone%20bold");
 expect(found.data.some((item:{slug:string})=>item.slug==="svg-fca4414435bfa4d530826139")).toBe(true);
 const first=await get("page=1");
 expect(first.meta.total).toBeGreaterThan(100000);
 const last=await get("page="+Math.ceil(first.meta.total/30));
 expect(last.meta.nextPage).toBeNull();
 expect(last.data.length).toBeGreaterThan(0);
 expect(last.data[0].apiDownloadUrl).toContain(last.data[0].slug);
});
