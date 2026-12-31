import {describe,expect,it} from "vitest";
import {GraphyVariantOptionsSchema,graphyParam,graphyVariantFont} from "./graphy-variant-options";
import {GraphyTextSchema} from "./graphy-text-types";
import {traceGraphyAlpha} from "./graphy-3d-renderer";

describe("Graphy configurator",()=>{
  it("validates independent per-preset settings and rejects invalid values",()=>{
    const v={form:3,typeStyle:"serif",wind:74,direction:245,distortion:12,
      gradient:{start:"#ffeeaa",end:"#1033aa",angle:120,amount:80},
      renderMode:"3d",scene:{depth:40,yaw:-30,pitch:12,lightAngle:240},params:{flow:70}};
    expect(GraphyTextSchema.safeParse({material:"water~2",variantOptions:{"water~2":v}}).success).toBe(true);
    expect(GraphyTextSchema.safeParse({material:"mud~7",variantOptions:{"mud~7":{form:1}}}).success).toBe(false);
    expect(GraphyTextSchema.safeParse({material:"mud~7",variantOptions:{"mud~7":{form:12}}}).success).toBe(true);
    expect(GraphyTextSchema.safeParse({material:"fire~2",variantOptions:{"fire~2":{form:1}}}).success).toBe(true);
    expect(GraphyVariantOptionsSchema.safeParse({wind:101}).success).toBe(false);
    expect(GraphyVariantOptionsSchema.safeParse({gradient:{start:"red",end:"#123456",angle:0,amount:50}}).success).toBe(false);
    expect(graphyParam(v as never,"flow")).toBe(.7);
    expect(graphyVariantFont("normal 700 100px sans-serif",100,2,{typeStyle:"mono"})).toContain("monospace");
  });
  it("preserves holes and disconnected islands in 3D outlines",()=>{
    const w=16,h=12,rgba=new Uint8ClampedArray(w*h*4);
    for(let y=1;y<10;y++)for(let x=1;x<9;x++)if(!(x>=3&&x<=6&&y>=3&&y<=7))rgba[(y*w+x)*4+3]=255;
    for(let y=2;y<5;y++)for(let x=12;x<15;x++)rgba[(y*w+x)*4+3]=255;
    const result=traceGraphyAlpha(rgba,w,h);
    expect(result.solids).toHaveLength(2);
    expect(result.solids.reduce((n,s)=>n+s.holes.length,0)).toBe(1);
  });
});
