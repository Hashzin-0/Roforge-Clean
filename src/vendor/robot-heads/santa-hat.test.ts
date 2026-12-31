import {test} from "vitest";
import assert from "node:assert/strict";
import {santaHatFrames,santaHatMetrics} from "./santa-hat.js";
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
