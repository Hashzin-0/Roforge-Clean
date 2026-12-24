import { describe,expect,it } from "vitest";
import { DEFAULT_HALFTONE,HALFTONE_SHAPES,HalftoneConfigSchema,generateHalftone,halftoneSvg,halftonePdf,sourceStrength } from "./halftone";

describe("Halftone",()=>{
  it("reproduz gradientes radiais, lineares e deslocados",()=>{
    expect(sourceStrength("radial",.5,.5)).toBe(1);
    expect(sourceStrength("radial",0,1,0,1)).toBe(1);
    expect(sourceStrength("linear",.5,1)).toBe(1);
    expect(sourceStrength("linear",1,.5,.5,.5,1,90)).toBeCloseTo(1);
    expect(sourceStrength("diamond",.8,.8)).toBe(0);
  });
  it("gera formas limitadas ao canvas e SVG para todos os símbolos",()=>{
    for(const shape of HALFTONE_SHAPES) {
      const config={...DEFAULT_HALFTONE,width:256,height:128,spacing:12,rotation:27,shape};
      expect(HalftoneConfigSchema.safeParse(config).success).toBe(true);
      const marks=generateHalftone(config);
      expect(marks.length).toBeGreaterThan(0);
      expect(marks.every(m=>m.x>=0&&m.x<256&&m.y>=0&&m.y<128&&m.radius>0&&m.opacity<=1)).toBe(true);
      expect(halftoneSvg(config,marks)).toContain('xmlns="http://www.w3.org/2000/svg"');
    }
  });
  it("amostra luminosidade e cor de imagens e respeita inversão",()=>{
    const config={...DEFAULT_HALFTONE,width:128,height:128,source:"image" as const,sourceColor:true,spacing:20};
    const pixels={width:1,height:1,data:new Uint8ClampedArray([255,80,40,255])};
    expect(generateHalftone(config,pixels)[0].color).toBe("#ff5028");
    const black={...pixels,data:new Uint8ClampedArray([0,0,0,255])};
    expect(generateHalftone(config,black)).toHaveLength(0);
    expect(generateHalftone({...config,invert:true},black).length).toBeGreaterThan(0);
  });
  it("gera PDF com dimensões e referência cruzada válidas",async()=>{
    const pdf=halftonePdf(new Uint8Array([255,216,255,217]),256,128);
    const bytes=new Uint8Array(await pdf.arrayBuffer());
    const text=new TextDecoder().decode(bytes);
    expect(pdf.type).toBe("application/pdf");
    expect(text).toContain("/MediaBox [0 0 192 96]");
    const offset=Number(/startxref\n(\d+)/.exec(text)?.[1]);
    expect(new TextDecoder().decode(bytes.slice(offset,offset+4))).toBe("xref");
  });
  it("escapa símbolos em SVG e rejeita configurações inválidas",()=>{
    const config={...DEFAULT_HALFTONE,shape:"glyph" as const,glyph:"<>&",width:128,height:128};
    expect(halftoneSvg(config,generateHalftone(config))).toContain("&lt;&gt;&amp;");
    expect(HalftoneConfigSchema.safeParse({...config,spacing:0}).success).toBe(false);
    expect(HalftoneConfigSchema.safeParse({...config,color:'" onload="x'}).success).toBe(false);
  });
});
