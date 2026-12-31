import {describe,expect,it} from "vitest";
import {classifySnowGesture,nextSnowStep,resolveFollowPoint,snowSpaceFree,type FollowBand} from "./snowman-model";
const band=(key:string,x:number,list:number[],step=4):FollowBand=>({key,x,step,tops:new Float32Array(list),label:key});
describe("seguimento de bonecos nas superfícies",()=>{
  it("preserva progresso fracionário e não teleporta ao consolidar uma posição",()=>{
    const b=band("a",10,[20,22,24,NaN,30]);
    const p=resolveFollowPoint(b,{key:"a",u:.375})!;
    expect(p.x).toBe(16);expect(p.y).toBe(23);
    const edge=resolveFollowPoint(b,{key:"a",u:.5})!;
    expect(edge.y).toBe(24);
  });
  it("avança sobre a superfície, salta vão pequeno e para diante de borda desconectada distante",()=>{
    const a=band("a",0,[20,20,20,NaN,20]),b=band("b",180,[20,20,20]);
    const target=resolveFollowPoint(b,{key:"b",u:1})!;
    const step=nextSnowStep([a,b],{key:"a",u:0},target,10)!;
    expect(step.x).toBe(4);
    const last=nextSnowStep([a,b],step.anchor,target,10)!;
    expect(last.x).toBe(8);
    const hop=nextSnowStep([a,b],last.anchor,target,10)!;
    expect(hop.jump).toBe(true);expect(hop.x).toBe(16);
    expect(nextSnowStep([a,b],hop.anchor,target,10)).toBeNull();
  });
  it("transfere apenas contornos que realmente se tocam",()=>{
    const a=band("a",0,[20,20,20]),b=band("b",9,[20,20,20]),far=band("far",180,[180,180]);
    const target=resolveFollowPoint(b,{key:"b",u:1})!;
    const step=nextSnowStep([a,b],{key:"a",u:1},target,10)!;
    expect(step.anchor.key).toBe("b");expect(step.x).toBe(9);
    const no=resolveFollowPoint(far,{key:"far",u:1})!;
    expect(nextSnowStep([a,far],{key:"a",u:1},no,10)).toBeNull();
  });
  it("não permite acumular, mas libera afastamento de bonecos próximos",()=>{
    const a=band("a",0,Array(20).fill(20)),target=resolveFollowPoint(a,{key:"a",u:1})!;
    expect(nextSnowStep([a],{key:"a",u:0},target,15,[{x:30,y:20,radius:15}])).toBeNull();
    const from=resolveFollowPoint(a,{key:"a",u:.4})!,next={...from,x:from.x-4};
    expect(snowSpaceFree(from,next,15,[{x:from.x+5,y:20,radius:15}])).toBe(true);
  });
  it("classifica o toque uma vez e nunca converte scroll em perseguição",()=>{
    expect(classifySnowGesture(3,2,"pending")).toBe("pending");
    expect(classifySnowGesture(15,3,"pending")).toBe("follow");
    expect(classifySnowGesture(3,15,"pending")).toBe("scroll");
    expect(classifySnowGesture(80,10,"scroll")).toBe("scroll");
    expect(classifySnowGesture(10,80,"follow")).toBe("follow");
  });
});
