import {describe,expect,it} from "vitest";
import {chooseGuideResource,guideNormalize,guideResourcePath,parseGuideRequest} from "./guide-contract";

describe("Gui page guidance",()=>{
  it("normalizes Portuguese text without changing its meaning",()=>{
    expect(guideNormalize("  AÇÃO  rápida ")).toBe("acao rapida");
  });
  it("accepts scoped requests but never selectors, code or URLs as arguments",()=>{
    expect(parseGuideRequest({query:"Baixar",kind:"button",resource_kind:"skill",resource_title:"UI Roblox"}))
      .toMatchObject({query:"Baixar",kind:"button",resourceKind:"skill",resourceTitle:"UI Roblox"});
    for(const bad of [{query:""},{query:"x",kind:"script"},{query:"x",selector:"body"},
      {query:"x",resource_kind:"skill"},{query:"x",occurrence:0},{query:"x",occurrence:1.5},
      {query:"x",resource_kind:"https",resource_title:"x"}])expect(parseGuideRequest(bad)).toBeNull();
  });
  it("does not pick a similar or ambiguous catalog entry",()=>{
    const rows=[{title:"UI Roblox",slug:"ui-roblox"},{title:"UI Roblox Avançada",slug:"ui-avancada"}];
    expect(chooseGuideResource(rows,"UI Roblox")).toEqual(rows[0]);
    expect(chooseGuideResource(rows,"UI")).toBeNull();
    expect(chooseGuideResource([...rows,rows[0]],"UI Roblox")).toBeNull();
  });
  it("constructs only local catalog paths from validated slugs",()=>{
    expect(guideResourcePath("skill",{slug:"ui-roblox"})).toBe("/catalogo/skill/ui-roblox");
    expect(guideResourcePath("assets",{slug:"tree",categories:["models-3d"]})).toBe("/catalogo/assets/models-3d/tree");
    expect(guideResourcePath("assets",{slug:"tree",categories:["../private"]})).toBeNull();
    expect(guideResourcePath("skill",{slug:"https://evil.test"})).toBeNull();
  });
});

import {guidePosition} from "./guide-contract";
describe("Gui placement",()=>{
  const view={width:390,height:800,top:64};
  const box=(left:number,top:number,width:number,height:number)=>({left,top,width,height,right:left+width,bottom:top+height});
  it("stays above a control when there is room",()=>{
    expect(guidePosition(box(130,300,130,40),72,view)).toEqual({x:159,y:220});
  });
  it("uses a free side rather than covering a control at the top",()=>{
    const p=guidePosition(box(130,65,130,40),72,view);
    expect(p.y).toBeGreaterThanOrEqual(105);
  });
  it("keeps the robot inside the viewport on narrow screens",()=>{
    const p=guidePosition(box(0,5,390,200),72,view);
    expect(p.x).toBeGreaterThanOrEqual(0);expect(p.x).toBeLessThanOrEqual(318);
    expect(p.y).toBeGreaterThanOrEqual(64);expect(p.y).toBeLessThanOrEqual(728);
  });
});
