import {test} from "vitest";
import assert from "node:assert/strict";
import {drawTrim,sampleTrimPath,type TrimBrushId} from "./trim";

const all:TrimBrushId[]=["rope","stitch","ribbon","lace","circuit"];
const points=[{x:10,y:40,pressure:.23},{x:120,y:40,pressure:1},{x:200,y:120,pressure:.65},{x:130,y:250,pressure:.7}];
test("arc-length sampler preserves the edges, normal, and pressure",()=>{
 const frames=sampleTrimPath(points,10);
 assert.deepEqual([frames[0].x,frames[0].y],[10,40]);
 assert.deepEqual([frames.at(-1)?.x,frames.at(-1)?.y],[130,250]);
 assert.ok(Math.abs(frames[5].pressure-(.23+(1-.23)*50/110))<1e-8);
 assert.ok(frames.every(p=>Math.abs(Math.hypot(p.nx,p.ny)-1)<1e-8));
 assert.ok(frames.slice(1).every((p,i)=>p.s>frames[i].s));
});
test("untrusted coordinates, duplicates, tiny pitch, and oversized work are bounded",()=>{
 const bounded=sampleTrimPath([{x:NaN,y:0,pressure:0},{x:0,y:0,pressure:NaN},{x:0,y:0,pressure:3},{x:3_000_000,y:0,pressure:-1}],0);
 assert.equal(bounded.length,1200);
 assert.equal(bounded[0].pressure,1);
 assert.equal(bounded.at(-1)?.pressure,0);
 assert.ok(bounded.every(p=>Number.isFinite(p.x+p.y+p.pressure+p.nx+p.ny)));
});

function record(id:TrimBrushId,variant:number){
 const events:unknown[][]=[];
 const names=["save","restore","moveTo","lineTo","stroke","fill","closePath","beginPath","arc","bezierCurveTo"];
 const mock={globalAlpha:.8} as unknown as CanvasRenderingContext2D;
 for(const n of names)
  Object.defineProperty(mock,n,{value:(...args:number[])=>{assert.ok(args.every(Number.isFinite));events.push([n,...args]);}});
 drawTrim(mock,id,points,24,variant,"#22dabc",.7);
 assert.deepEqual(events[0],["save"]);assert.deepEqual(events.at(-1),["restore"]);
 assert.ok(events.length>20&&events.length<20000);
 return JSON.stringify(events);
}
test("all five trims draw unique, reproducible geometry for each accepted variant",()=>{
 for(const id of all){
  const outputs=new Set(Array.from({length:5},(_,i)=>record(id,i)));
  assert.equal(outputs.size,5,id);
  assert.equal(record(id,3),record(id,3));
 }
});
