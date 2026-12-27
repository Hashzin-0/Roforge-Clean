import {describe,expect,it} from "vitest";
import {controlTapDelayMs,isControlTouch,mobilePetFrameMs,mobilePetInterval,petBitmapBudget,petMarkerSize,petSprite,petSpritePosition,trackPetScroll,longScrollReturnMs,scrollContinuityMs} from "./render-budget";

describe("isolated cursor rendering",()=>{
 it("never gives a mobile decoration a viewport-sized bitmap",()=>{
  const b=petBitmapBudget(3,true);
  expect(b.ratio).toBe(1.25);
  const old=390*844*2**2;
  expect((b.width*b.height+b.marker*b.marker)/old).toBeLessThan(.08);
  expect(mobilePetFrameMs).toBeCloseTo(33.33,1);
 });
 it("backs off CPU-heavy mobile draws without lowering the fast-device cap",()=>{
  expect(mobilePetInterval(5)).toBe(mobilePetFrameMs);
  expect(mobilePetInterval(18)).toBe(54);
  expect(mobilePetInterval(65)).toBeCloseTo(83.33,1);
 });
 it("places the sprite and the exact hit anchor in the same coordinates",()=>{
  const p=petSpritePosition(7.5,332);
  expect(p.x+petSprite.anchorX).toBe(7.5);
  expect(p.y+petSprite.anchorY).toBe(332);
  expect(petMarkerSize).toBeGreaterThan(24);
 });
 it("identifies nested semantic controls for deferred tap reactions",()=>{
  expect(controlTapDelayMs).toBeGreaterThan(mobilePetFrameMs);
  const target=(kind:string)=>({kind}) as unknown as EventTarget;
  const isControl=(v:EventTarget,selector:string)=>selector.includes((v as unknown as {kind:string}).kind);
  for(const control of ["button",'[role="tab"]','[role="slider"]',"a[href]","[data-cursor-pet-ignore]"]){
   expect(isControlTouch([target("svg"),target("path"),target(control)],isControl)).toBe(true);
  }
  expect(isControlTouch([target("article"),target("div")],isControl)).toBe(false);
 });
 it("expires only after continuous scrolling, not from standing still after a swipe",()=>{
  expect(trackPetScroll(500,-Infinity,-Infinity)).toEqual({start:500,exhausted:false});
  expect(trackPetScroll(500+longScrollReturnMs,500+longScrollReturnMs-160,500)).toEqual({start:500,exhausted:true});
  expect(trackPetScroll(500+longScrollReturnMs,500+longScrollReturnMs-scrollContinuityMs-1,500))
    .toEqual({start:500+longScrollReturnMs,exhausted:false});
 });

});
