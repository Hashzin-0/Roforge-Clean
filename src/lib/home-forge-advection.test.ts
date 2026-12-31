import {test} from "vitest";
import assert from "node:assert/strict";
import {createForgeHeatMask} from "./home-forge-advection";

function make(){
 const source=new Uint8ClampedArray([255,255,255,255,255,255,255,0,255,255,255,255,255,255,255,0]);
 const thresholds=new Float32Array([.2,.2,.2,.2]);
 return createForgeHeatMask({x:0,y:0,width:200,height:200,markX:30,markY:150,markWidth:140,markHeight:35},source,thresholds,2,2,true);
}
test("the stencil injects only after ignition and advects toward the top",()=>{
 const mask=make();
 assert.ok(mask.advance(.034,.1).every(v=>v===0));
 const initial=mask.advance(.067,.22);
 let initialY=0,initialN=0;
 initial.forEach((v,i)=>{if(v>.1){initialY+=Math.floor(i/mask.width);initialN++;}});
 assert.ok(initialN>0);
 const center=initialY/initialN;
 for(let i=3;i<=12;i++)mask.advance(i/30+.001,.5);
 const later=mask.advance(.435,.5);
 let laterY=0,laterN=0;
 later.forEach((v,i)=>{if(v>.1){laterY+=Math.floor(i/mask.width);laterN++;}});
 assert.ok(laterN>0&&laterY/laterN<center);
 assert.ok(later.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
});
test("the heat mask is deterministic and its opacity is bounded",()=>{
 const a=make(),b=make();
 for(let i=1;i<20;i++){
  assert.deepEqual(a.advance(i/30,.25+i/40),b.advance(i/30,.25+i/40));
 }
 assert.equal(a.alpha(0),0);assert.equal(a.alpha(1),255);
});
