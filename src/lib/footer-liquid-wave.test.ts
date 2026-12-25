import {describe,expect,it} from "vitest";
import {footerLiquidHeight,footerShockwave,pushFooterPulse,FOOTER_FILL_BOTTOM,FOOTER_PULSE_MS} from "./footer-liquid-wave";
describe("footer liquid field",()=>{
 it("uses the pointer vertical position and softly affects adjacent letters",()=>{
  const contact={x:240,y:-31,strength:1};
  expect(footerLiquidHeight(240,600,[],contact)).toBe(FOOTER_FILL_BOTTOM+31);
  expect(footerLiquidHeight(390,600,[],contact)).toBeGreaterThan(footerLiquidHeight(390,600,[]));
  expect(footerLiquidHeight(730,600,[],contact)).toBeCloseTo(footerLiquidHeight(730,600,[]),3);
 });
 it("adds rapid clicks to existing waves and cleans up expired impulses",()=>{
  const first=pushFooterPulse([],{x:260,at:0});
  const second=pushFooterPulse(first,{x:260,at:70});
  expect(footerLiquidHeight(305,160,second)).toBeGreaterThan(footerLiquidHeight(305,160,first));
  expect(footerLiquidHeight(305,160,second)).toBeGreaterThan(footerLiquidHeight(305,160,[second[1]]));
  expect(pushFooterPulse(second,{x:120,at:FOOTER_PULSE_MS+100})).toHaveLength(1);
 });
});

describe("Homepage footer click wave",()=>{
 const width=1134;
 const delta=(x:number,now:number,pulses:Parameters<typeof footerLiquidHeight>[2])=>
  footerLiquidHeight(x,now,pulses,undefined,width)-footerLiquidHeight(x,now,[],undefined,width);

 it("travels from either end to the opposite end with a visible crest",()=>{
  for(const [origin,opposite] of [[18,width-18],[width-18,18]]){
   const pulses=pushFooterPulse([],{x:origin,at:0});
   expect(delta(origin,95,pulses)).toBeGreaterThan(50);
   expect(delta(opposite,300,pulses)).toBe(0);
   expect(delta(opposite,725,pulses)).toBeGreaterThan(50);
   expect(delta(opposite,FOOTER_PULSE_MS,pulses)).toBe(0);
  }
 });
 it("propagates from the middle to both sides, and overlaps rapid taps",()=>{
  const first=pushFooterPulse([],{x:width/2,at:0});
  const second=pushFooterPulse(first,{x:width/2,at:65});
  for(const x of [0,width]){
   expect(delta(x,435,second)).toBeGreaterThan(delta(x,435,first));
   expect(delta(x,435,second)).toBeGreaterThan(delta(x,435,[second[1]]));
  }
 });
 it("leaves hover physics and the shared footer default untouched",()=>{
  const contact={x:240,y:-31,strength:1};
  for(const x of [0,240,735,width]){
   expect(footerLiquidHeight(x,600,[],contact,width)).toBe(footerLiquidHeight(x,600,[],contact));
  }
  expect(delta(width-18,725,[{x:18,at:0}])).toBeGreaterThan(
   footerLiquidHeight(width-18,725,[{x:18,at:0}])-footerLiquidHeight(width-18,725,[]));
 });
});

describe("Original wordmark shock layered over the fillwave",()=>{
 it("sends a damped horizontal impulse in both directions, delayed 65 ms per letter",()=>{
  const pulse=[{hit:3,at:100}];
  expect(footerShockwave(2,164,pulse)).toEqual({offset:0,glow:0});
  expect(footerShockwave(3,650,pulse).offset).toBe(0);
  for (let i=1;i<=3;i++){
   const left=footerShockwave(3-i,100+i*65+675,pulse);
   const right=footerShockwave(3+i,100+i*65+675,pulse);
   expect(right.offset).toBeCloseTo(23*(1-.5*.55),8);
   expect(left.offset).toBeCloseTo(-right.offset,8);
   expect(left.glow).toBeGreaterThan(.9);
  }
  expect(footerShockwave(0,2700,pulse)).toEqual({offset:0,glow:0});
 });
 it("accumulates rapid shocks without restarting the fill or attenuating earlier hits",()=>{
  const first={hit:1,at:100},second={hit:1,at:140};
  const source=260,width=1134,now=810;
  const one=footerShockwave(3,now,[first]);
  const two=footerShockwave(3,now,[first,second]);
  expect(two.offset).toBeGreaterThan(one.offset);
  expect(two.glow).toBeGreaterThan(one.glow);
  expect(footerLiquidHeight(570,now,[{x:source,at:100},{x:source,at:140}],undefined,width)).toBeGreaterThan(
   footerLiquidHeight(570,now,[{x:source,at:100}],undefined,width)
  );
 });
});
