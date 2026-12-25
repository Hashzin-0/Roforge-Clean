import {describe,expect,it} from "vitest";
import {footerLiquidHeight,pushFooterPulse,FOOTER_FILL_BOTTOM,FOOTER_PULSE_MS} from "./footer-liquid-wave";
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
