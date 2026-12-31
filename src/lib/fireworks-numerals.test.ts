import {describe,expect,it} from "vitest";
import {NUMERAL_FORMS,numeralParticles,numeralPoint,numeralPosition,numeralRockets} from "./fireworks-numerals";
import {pickFireworkComposition,compositionLightEvents} from "./firework-composition";

describe("Blender numeral studies",()=>{
 it("decodes every authored particle, with finite trajectories and individual timing",()=>{
  const counts=[510,660,700,650,848];
  NUMERAL_FORMS.forEach((form,i)=>{
   const particles=numeralParticles(form);expect(particles).toHaveLength(counts[i]);
   expect(new Set(particles.map(p=>p.start)).size).toBeGreaterThan(10);
   for(const p of particles){
    expect(p.life).toBeGreaterThan(0);expect(p.r).toBeGreaterThan(0);
    expect(numeralPoint(p,0)).toEqual(p.path[0]);
    expect(numeralPoint(p,1)).toEqual(p.path[5]);
   }
  });
 });
 it("uses separate launches for the four digits and follows their light",()=>{
  const particles=numeralParticles("sequence");
  const starts=particles.map(p=>p.start);
  expect(Math.max(...starts)-Math.min(...starts)).toBeGreaterThan(.25);
  const o={x:100,y:100,fromX:100,fromY:300,radius:80,ascent:1,burst:.5};
  const p=numeralPosition(particles[0],.45,o);
  expect(Number.isFinite(p.x)&&Number.isFinite(p.y)).toBe(true);
  const c={family:7,tail:10,effect:"classic" as const,seed:5,scale:1,numberForm:"sequence" as const};
  const lights=compositionLightEvents(c,o);
  const rockets=numeralRockets();expect(rockets).toHaveLength(4);
  expect(rockets.every((r,i)=>r.count>0&&(i===0||r.at>rockets[i-1].at))).toBe(true);
  expect(lights).toHaveLength(13);expect(lights.every(l=>l.at>=0&&l.at<=1)).toBe(true);
 });
 it("does not show a stale year in later ceremonies",()=>{
  expect(pickFireworkComposition(()=>0,undefined,2027).numberForm).toBe("plain");
  expect(pickFireworkComposition(()=>0,undefined,2028).numberForm).toBeUndefined();
 });
});
