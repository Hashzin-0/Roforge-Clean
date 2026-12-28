import {describe,it,expect} from "vitest";
import {BRUSH_BEHAVIOR,BRUSH_PRESETS} from "./presets";
import {DEFAULT_BRUSH,addBrushPathPoint,chooseBrushPreset,createSampler,orientBrushObject,sampleBrush,stepBrushVariant} from "./engine";
import {brushFillBounds} from "./composition";
const p=(x:number,y=7)=>({x,y,pressure:1});
describe("gestos de pincel por comportamento",()=>{
  it("põe só uma pena, folha ou carimbo importado a cada gesto",()=>{
    for(const preset of ["feather","leaf","custom"] as const){
      const skin=chooseBrushPreset(DEFAULT_BRUSH,preset,3),s=createSampler();
      const first=sampleBrush(s,p(40),skin,5);
      expect(first).toHaveLength(1);
      for(const x of [70,120,220])expect(sampleBrush(s,p(x),skin,5)).toEqual([]);
      expect(orientBrushObject(first[0],p(120),preset).x).toBe(40);
      expect(orientBrushObject(first[0],p(120),preset).angle).not.toBe(first[0].angle);
    }
  });
  it("troca a variante da corrente só no início de outra corrente, mesmo com configuração antiga de multicombinação",()=>{
    const cfg={...chooseBrushPreset(DEFAULT_BRUSH,"chain"),selectedVariants:[0,2,4],autoAlternate:true,distribution:"stamp" as const};
    expect(Array.from({length:4},(_,i)=>{
      const s=createSampler(5,i);const selected=sampleBrush(s,p(0),cfg,5);
      expect(sampleBrush(s,p(180),cfg,5)).toHaveLength(0);
      return selected[0].variant;
    })).toEqual([0,2,4,0]);
  });
  it("toda variação manual é acionável sem forçar aleatoriedade ou acumular a escolha anterior",()=>{
    const manual=chooseBrushPreset(DEFAULT_BRUSH,"chain");
    const next=stepBrushVariant(manual,5,1);
    expect(next.activeVariant).toBe(1);expect(next.selectedVariants).toEqual([1]);expect(next.autoAlternate).toBe(false);
    expect(Object.keys(BRUSH_BEHAVIOR)).toHaveLength(BRUSH_PRESETS.length+1);
  });
  it("mantém o início e fim de trajetos longos e de alto volume",()=>{
    const points=[p(0)];
    for(let i=1;i<5200;i++)addBrushPathPoint(points,p(i));
    expect(points.length).toBeLessThanOrEqual(1200);expect(points[0].x).toBe(0);expect(points.at(-1)?.x).toBe(5199);
    expect(points.every((m,i)=>i===0||m.x>points[i-1].x)).toBe(true);
  });
  it("preenche área em qualquer direção e limita o clique às bordas",()=>{
    expect(brushFillBounds(p(90,80),p(30,35),48,100,100)).toEqual({left:30,top:35,width:60,height:45});
    expect(brushFillBounds(p(0,0),p(0,0),48,100,100)).toEqual({left:0,top:0,width:24,height:24});
  });
});
