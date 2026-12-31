import { describe,expect,it } from "vitest";
import {anchorIndex,appendSnowball,attachDefault,circles,hitBandSample,hitSnowman,makeSnowman,snapSnowPart} from "./snowman-model";
describe("bonecos ancorados e acessórios",()=>{
  const anchor={key:"7:word2",u:.45};
  it("mantém base maior, libera exatamente duas mãos, dois olhos e cenoura ao chegar a duas bolas, e roupa na terceira",()=>{
    const one=makeSnowman("a",anchor,25);expect(one.parts).toHaveLength(0);
    const two=appendSnowball(one,500);expect(two.radii[0]).toBeGreaterThan(two.radii[1]);
    expect(two.parts.map(p=>p.kind)).toEqual(["leftBranch","rightBranch","leftEye","rightEye","nose"]);
    const three=appendSnowball(two,500);
    expect(three.radii[1]).toBeGreaterThan(three.radii[2]);
    expect(three.parts.map(p=>p.kind)).toEqual(["leftBranch","rightBranch","leftEye","rightEye","nose","hat","scarf"]);
    expect(appendSnowball(three,100)).toBe(three);
    expect(three.anchor).toEqual(anchor);
  });
  it("encaixa olhos e nariz em qualquer bola e rejeita fora do corpo",()=>{
    const m=appendSnowball(makeSnowman("a",anchor,25),20),c=circles(m.radii)[0];
    expect(hitSnowman(m,0,c.y)).toBe(true);expect(hitSnowman(m,150,-10)).toBe(false);
    expect(snapSnowPart(m,"nose",c.r*.4,c.y+2)?.ball).toBe(0);
    expect(snapSnowPart(m,"leftEye",0,c.y)?.ball).toBe(0);
    expect(snapSnowPart(m,"nose",1000,1000)).toBeNull();
    const branch=snapSnowPart(m,"leftBranch",c.r*.2,c.y-c.r*.3)!;
    expect(Math.hypot(branch.x,branch.y)).toBeCloseTo(1);
    expect(attachDefault(m,"rightEye").parts.find(p=>p.kind==="rightEye")?.ball).toBe(1);
  });
  it("não confunde vãos transparentes de letras e chanfros com área suportada",()=>{
    const tops=new Float32Array([14,12,10,NaN,NaN,NaN,8,9,11]);
    expect(hitBandSample(tops,0,4,16,10)).toBeNull();
    expect(hitBandSample(tops,0,4,8,10)?.index).toBe(2);
    expect(hitBandSample(tops,0,4,8,60)).toBeNull();
    expect(anchorIndex(tops,.5)).toBeNull();
    expect(anchorIndex(tops,1)).toBe(8);
  });
});
