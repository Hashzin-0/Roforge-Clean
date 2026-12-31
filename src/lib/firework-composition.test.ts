import {describe,expect,it} from "vitest";
import {pickFireworkComposition,compositionModel,compositionChildren,compositionLightEvents,paintFireworkComposition} from "./firework-composition";
import {v2BurstState} from "./fireworks-v2";
describe("independent firework composition",()=>{
 it("draws tail, shape and effect independently, without an exact repeat",()=>{
  const values=[.71,.22,.71,.5,.1];let i=0;
  const c=pickFireworkComposition(()=>values[i++%values.length]);
  expect(c).toMatchObject({family:7,tail:2,effect:"multi"});
  expect(compositionModel(c).family).toBe("Coração");
 });
 it("pairs a heart with an actual star model inside it",()=>{
  const c={family:7,tail:2,effect:"nested" as const,seed:42,scale:1};
  const children=compositionChildren(c,{x:100,y:100,fromX:100,fromY:200,radius:80,ascent:1,burst:.4});
  expect(children).toHaveLength(1);expect(children[0].id%10).toBe(6);
 });
 it("creates several staggered child explosions",()=>{
  const c={family:1,tail:4,effect:"multi" as const,seed:42,scale:1};
  const kids=compositionChildren(c,{x:100,y:100,fromX:100,fromY:200,radius:80,ascent:1,burst:.4});
  expect(kids.length).toBeGreaterThanOrEqual(3);
  expect(new Set(kids.map(k=>k.at)).size).toBe(kids.length);
 });
 it("launches every secondary bloom from a real parent ember in screen space",()=>{
  const c={family:1,tail:4,effect:"multi" as const,seed:42,scale:1};
  const o={x:100,y:100,fromX:100,fromY:300,radius:80,ascent:1,burst:.4,rotation:.73};
  const stars=compositionModel(c).burst.filter(p=>p.kind==="star");
  const kids=compositionChildren(c,o);
  kids.forEach((kid,i)=>{
   const p=stars[Math.floor((i+.3)*stars.length/kids.length)%stars.length].points[0];
   const state=v2BurstState(kid.at),size=o.radius*.5;
   expect(kid.x).toBeCloseTo(o.x+(p[0]*Math.cos(o.rotation)+p[1]*Math.sin(o.rotation))*size*state.scale);
   expect(kid.y).toBeCloseTo(o.y-p[2]*size*state.scale+size*state.fall);
  });
 });
});

describe("loop profiles compose independently",()=>{
 it("selects both new tails and combines them with all ten families and six effects",()=>{
  const picks=[.85,.99];
  for(const [i,p] of picks.entries()){
   const r=[.72,p,.8,.6,.5];let j=0;
   expect(pickFireworkComposition(()=>r[j++%r.length]).tail).toBe(10+i);
  }
  const options={x:100,y:100,fromX:100,fromY:200,radius:80,ascent:1,burst:.4};
  for(let tail=10;tail<=11;tail++)for(let family=0;family<10;family++)for(const effect of ["classic","glitter","cascade","strobe","multi","nested"] as const){
   const c={tail,family,effect,seed:42,scale:1};
   expect(compositionModel(c).id%10).toBe(family);
   expect(compositionChildren(c,options).every(child=>child.id>=0&&child.id<100)).toBe(true);
  }
 });
});

describe("light follows the particles",()=>{
 it("emits staggered, bounded lights for the cascade rather than one page-wide flash",()=>{
  const c={family:1,tail:7,effect:"cascade" as const,seed:172,scale:1};
  const lights=compositionLightEvents(c,{x:100,y:100,fromX:100,fromY:300,radius:80,ascent:1,burst:0});
  expect(lights).toHaveLength(10);
  expect(lights.every(l=>Number.isFinite(l.x)&&Number.isFinite(l.y)&&l.radius>0)).toBe(true);
  expect(lights.slice(1).every((l,i)=>l.at>=lights[i].at)).toBe(true);
  expect(new Set(lights.slice(1).map(l=>Math.round(l.y))).size).toBeGreaterThan(1);
 });
 it("keeps secondary burst illumination aligned with the secondary geometry",()=>{
  const c={family:7,tail:2,effect:"nested" as const,seed:42,scale:1};
  const o={x:100,y:100,fromX:100,fromY:300,radius:80,ascent:1,burst:0};
  const child=compositionChildren(c,o)[0],light=compositionLightEvents(c,o)[1];
  expect(light).toMatchObject({x:child.x,y:child.y,at:child.at,color:child.color});
 });
});
describe("cursor top-edge ascent",()=>{
 it("omits all visual ascent profiles including numerical rockets, but paints the burst",()=>{
  let marks=0;
  const ctx={save(){},restore(){},beginPath(){},arc(){marks++;},fill(){},stroke(){marks++;},moveTo(){},lineTo(){},quadraticCurveTo(){}} as unknown as CanvasRenderingContext2D;
  const options={x:3,y:3,fromX:3,fromY:3,radius:80,ascent:.9,burst:-1,hideAscent:true};
  for(const tail of [0,10,11])for(const numberForm of [undefined,"plain","sequence"] as const){
   const c={family:1,tail,effect:"classic" as const,seed:42,scale:1,numberForm};
   marks=0;paintFireworkComposition(ctx,c,options);expect(marks).toBe(0);
   paintFireworkComposition(ctx,c,{...options,ascent:1,burst:.5});expect(marks).toBeGreaterThan(0);
  }
 });
});
