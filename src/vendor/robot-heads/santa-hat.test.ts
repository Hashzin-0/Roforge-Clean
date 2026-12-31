import {test,vi} from "vitest";
import assert from "node:assert/strict";
import {santaHatFrames,santaHatMetrics,drawSantaHat} from "./santa-hat.js";
test("all 360-degree atlas indices are valid and wrap correctly at the seam",()=>{
 for(let yaw=-Math.PI*8;yaw<Math.PI*8;yaw+=.013)for(const pitch of [-.7,-.36,-.2,0,.2,.36,.7]){
  const frames=santaHatFrames(yaw,pitch);
  assert.ok(frames.length===1);
  assert.ok(frames.every(([y,p,w])=>y>=0&&y<48&&p>=0&&p<5&&w>0&&w<=1));
  assert.ok(Math.abs(frames.reduce((s,v)=>s+v[2],0)-1)<.0005);
 }
 assert.deepEqual(santaHatFrames(0,0),santaHatFrames(Math.PI*2,0));
});
test("unavailable hat returns the original renderer metrics unchanged",()=>{
 const base={unit:72,padTop:2,padBottom:2,padSide:2,cx:36,cy:36};
 assert.equal(santaHatMetrics(base,null),base);
});

test("reuses full-resolution atlas cells and unchanged lighting without touching the source",()=>{
 let atlasReads=0,scratchDraws=0,gradients=0;
 const atlas={} as HTMLImageElement;
 const makeCanvas=()=>{
  const canvas={width:0,height:0,getContext:()=>ctx};
  const ctx={canvas,setTransform(){},clearRect(){},fillRect(){},
   drawImage(source:unknown){if(source===atlas)atlasReads++;else scratchDraws++;},
   createRadialGradient(){gradients++;return {addColorStop(){}};}};
  return canvas;
 };
 vi.stubGlobal("document",{createElement:makeCanvas});
 try{
  const target={canvas:{},save(){},restore(){},setTransform(){},drawImage(){}};
  const pose={yaw:0,pitch:0,roll:0,sx:1,sy:1};
  const draw=(pulse:number)=>drawSantaHat(target as unknown as CanvasRenderingContext2D,atlas,()=>[0,0],72,pose,[255,100,40],pulse);
  draw(0);draw(0);assert.equal(atlasReads,1);assert.equal(gradients,0);
  draw(.5);draw(.5);assert.equal(scratchDraws,1);assert.equal(gradients,1);
  draw(.7);assert.equal(scratchDraws,2);assert.equal(gradients,1);
 }finally{vi.unstubAllGlobals();}
});
