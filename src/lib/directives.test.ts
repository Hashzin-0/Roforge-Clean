import {describe,expect,it} from "vitest";
import {DIRECTIVE_LIMITS,countDirectiveCharacters,directiveFilterSchema,filterDirectives,getDirectiveBySlug,getDirectiveIndex,validateDirectiveText} from "./directives";
describe("catálogo de diretrizes",()=>{
  it("respeita limites estritos por tipo, inclusive quebras de linha",()=>{
    expect(DIRECTIVE_LIMITS).toEqual({geral:4999,projeto:7999});
    expect(validateDirectiveText("geral","a".repeat(4999))).toBe(4999);
    expect(()=>validateDirectiveText("geral","a".repeat(5000))).toThrow(/limite/);
    expect(validateDirectiveText("projeto","a".repeat(7999))).toBe(7999);
    expect(()=>validateDirectiveText("projeto","a".repeat(8000))).toThrow(/limite/);
    expect(countDirectiveCharacters("A\nB")).toBe(3);
    expect(countDirectiveCharacters("😀")).toBe(1);
  });
  it("carrega arquivos reais e metadados completos",async()=>{
    const items=await getDirectiveIndex();
    expect(items).toHaveLength(11);
    expect(items.map(item=>item.scope).sort()).toEqual(["geral","geral","geral","geral","projeto","projeto","projeto","projeto","projeto","projeto","projeto"]);
    for(const item of items){
      const detail=await getDirectiveBySlug(item.slug);
      expect(detail?.content.length).toBeGreaterThan(50);
      expect(detail?.characters).toBeLessThan(item.scope==="geral"?5000:8000);
      expect(detail?.author).toBeTruthy();
      expect(detail?.authorUrl).toMatch(/^https:\/\//);
      expect(detail?.sourceUrl).toMatch(/^https:\/\/github.com\//);
      expect(detail?.downloadUrl).toContain(item.slug);
      expect(item).not.toHaveProperty("content");
    }
        expect((await getDirectiveBySlug("roblox-integral"))?.characters).toBe(4999);
    expect((await getDirectiveBySlug("roblox-engenharia-avancada"))?.characters).toBe(7996);
    expect((await getDirectiveBySlug("roblox-essencial"))?.characters).toBe(2498);
    expect((await getDirectiveBySlug("roblox-engenharia-compacta"))?.characters).toBe(3998);
    expect((await getDirectiveBySlug("roforge-mcp-skills"))?.content).toContain("catalog.file");
    expect(await getDirectiveBySlug("inexistente")).toBeNull();
    expect(await getDirectiveBySlug("operacao-geral")).toBeNull();
    expect(await getDirectiveBySlug("desenvolvimento-pr")).toBeNull();
  });
  it("filtra origem, tipo, busca e recusa parâmetros inválidos",async()=>{
    const items=await getDirectiveIndex();
    expect(filterDirectives(items,{scope:"geral"})).toHaveLength(4);
    expect(filterDirectives(items,{scope:"projeto"})).toHaveLength(7);
    expect(filterDirectives(items,{origin:"external"})).toEqual([]);
    expect(filterDirectives(items,{q:"MicroProfiler"})).toHaveLength(1);
    expect(directiveFilterSchema.safeParse({scope:"outra"}).success).toBe(false);
    expect(directiveFilterSchema.safeParse({unknown:"x"}).success).toBe(false);
    expect(directiveFilterSchema.safeParse({q:"x".repeat(81)}).success).toBe(false);
  });
});
