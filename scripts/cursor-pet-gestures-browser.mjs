import assert from "node:assert/strict";
import { createServer } from "node:http";
import { build } from "esbuild";
import { resolve } from "node:path";

const {chromium}=await import(process.env.ROFORGE_PLAYWRIGHT??"playwright");
const bundle=await build({
 stdin:{contents:`import React from "react";
 import {createRoot} from "react-dom/client";
 import {CursorPetEffect} from "./src/components/cursor-pet";
 createRoot(document.querySelector("#pet")).render(React.createElement(CursorPetEffect,{pet:"orange"}));`,
 resolveDir:process.cwd(),loader:"tsx"},
 bundle:true,jsx:"automatic",write:false,platform:"browser",alias:{"@":resolve("src")},
});
const server=createServer((req,res)=>{
 if(req.url==="/bundle.js"){res.setHeader("content-type","text/javascript");res.end(bundle.outputFiles[0].text);return;}
 res.setHeader("content-type","text/html;charset=utf-8");res.end(`<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
 body{margin:0;min-height:3200px;background:#20201e}button{position:absolute;left:275px;top:40px;width:84px;height:52px;}
 </style><button onclick="this.dataset.clicked='true'">Catálogo</button><div id="pet"></div><script src="/bundle.js"></script></html>`);
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const url=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({executablePath:process.env.ROFORGE_CHROMIUM||undefined,args:["--no-sandbox"]});
const pet=page=>page.locator("canvas[data-cursor-pet-state]");
const marker=page=>page.locator("#pet canvas").nth(1);
const waitForState=(page,value,timeout=8000)=>page.waitForFunction(state=>document.querySelector("canvas[data-cursor-pet-state]")?.dataset.cursorPetState===state,value,{timeout});
const rest=page=>page.locator('canvas[data-cursor-pet-rest="sleeping"]');
const markerIsVisible=page=>marker(page).evaluate(n=>getComputedStyle(n).visibility==="visible");
try{
 const touch=await browser.newPage({viewport:{width:390,height:760},isMobile:true,hasTouch:true});
 const errors=[];touch.on("pageerror",e=>errors.push(e.message));
 await touch.addInitScript(()=>{Math.random=()=>0;});
 await touch.goto(url);
 await pet(touch).waitFor();
 await touch.evaluate(()=>{
  window.__petTrace=[];
  const node=document.querySelector("canvas[data-cursor-pet-state]"), aim=document.querySelectorAll("#pet canvas")[1];
  const save=()=>window.__petTrace.push({state:node.dataset.cursorPetState,clip:node.dataset.cursorPetClip,
   rest:node.dataset.cursorPetRest,at:performance.now(),aim:getComputedStyle(aim).visibility,pos:node.style.transform,y:window.scrollY});
  new MutationObserver(save).observe(node,{attributes:true});
  new MutationObserver(save).observe(aim,{attributes:true}); save();
 });
 await touch.getByRole("button",{name:"Catálogo"}).tap();
 await touch.locator("button[data-clicked=true]").waitFor();
 await touch.locator('canvas[data-cursor-pet-clip="pawLeft"]').waitFor({timeout:8000});
 await waitForState(touch,"pinned");
 assert.equal(await touch.evaluate(()=>window.__petTrace.some(f=>f.aim==="visible")),false);
 const tapEnd=await pet(touch).evaluate(n=>n.style.transform);
 // The exact anchor is stable while the native clip changes, not arrested in a walking frame.
 await touch.waitForFunction(()=>document.querySelector('canvas[data-cursor-pet-state=pinned]')?.dataset.cursorPetClip==="sit");
 assert.equal(await pet(touch).evaluate(n=>n.style.transform),tapEnd);
 const cdp=await touch.context().newCDPSession(touch);
 const event=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y,id:1,radiusX:3,radiusY:3,force:.8}]});
 await event("touchStart",45,470);
 await event("touchMove",96,473);
 await touch.waitForFunction(()=>getComputedStyle(document.querySelectorAll("#pet canvas")[1]).visibility==="visible");
 await event("touchMove",140,472);
 await event("touchMove",141,400);
 await event("touchMove",144,312);
 assert.equal(await touch.evaluate(()=>window.scrollY),0,"turning upwards mid-drag must not start scrolling");
 const at=await marker(touch).evaluate(n=>{const m=new DOMMatrix(getComputedStyle(n).transform);return [m.m41+16,m.m42+16]});
 assert.deepEqual(at,[144,312]);
 await event("touchEnd");
 await waitForState(touch,"pinned");
 assert.equal(await markerIsVisible(touch),false);
 const pinned=await pet(touch).evaluate(n=>n.style.transform);
 await event("touchStart",320,480);
 await event("touchMove",319,408);
 await event("touchMove",319,305);
 await event("touchMove",316,245);
 await event("touchEnd");
 await touch.waitForFunction(()=>window.scrollY>30);
 assert.equal(await markerIsVisible(touch),false,"fresh vertical swipe is native scroll without an aim");
 assert.equal(await pet(touch).evaluate(n=>n.style.transform),pinned,"scroll preserves the last painted anchor");
 // Fatigue can finish before or after the existing idle-return timer.
 // Do not force the bookmarked point to sleep before moving to the corner.
 await touch.waitForFunction(()=>window.__petTrace.some(f=>f.state==="returning"),undefined,{timeout:15000});
 await waitForState(touch,"parked");
 await rest(touch).waitFor({timeout:19500});
 const trace=await touch.evaluate(()=>window.__petTrace);
 const nativeMoves=trace.filter(f=>f.state==="returning").map(f=>f.pos);
 assert(new Set(nativeMoves).size>=3,"return to corner must not teleport");
 const chair=trace.find(f=>f.state==="pinned"&&f.clip==="sit"&&f.pos===pinned);
 const slept=trace.find(f=>f.state==="parked"&&f.clip==="sleep");
 assert(chair&&slept&&slept.at-chair.at>=8400,"scroll and corner return must not skip the awake rest");
 assert(trace.some(f=>f.clip==="loading"&&f.at>=chair.at&&f.at<slept.at));
 const firstSleep=trace.find(f=>f.clip==="sleep"&&f.at>=chair.at);
 assert(firstSleep&&firstSleep.at-chair.at>=8400);
 assert(trace.some(f=>f.state==="parked"&&f.clip==="sit"));
 assert(trace.some(f=>f.state==="parked"&&f.clip==="lieDown"));
 const drawing=touch.locator(".rf-cursor-pet-hit");
 const first=await drawing.getAttribute("d");
 await touch.waitForFunction(d=>document.querySelector(".rf-cursor-pet-hit").getAttribute("d")!==d,first,{timeout:3500});
 await touch.evaluate(()=>window.scrollTo(0,0));
 await touch.getByRole("button",{name:"Catálogo"}).tap();
 await waitForState(touch,"following");
 assert.equal(await markerIsVisible(touch),false);
 assert.deepEqual(errors,[]);
 await touch.close();

 const phone=await browser.newPage({viewport:{width:390,height:760},isMobile:true,hasTouch:true});
 await phone.goto(url);await pet(phone).waitFor();
 await phone.touchscreen.tap(52,492);await waitForState(phone,"pinned");
 const cdp=await phone.context().newCDPSession(phone);
 const touch=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y,id:1}]});
 await phone.evaluate(()=>{
  window.chaseFrames=[];
  const layer=document.querySelector("canvas[data-cursor-pet-state]");
  let ticks=0;
  const scan=(time)=>{
   const m=new DOMMatrix(getComputedStyle(layer).transform);
   window.chaseFrames.push({time,x:m.m41+122,y:m.m42+139,state:layer.dataset.cursorPetState});
   if(++ticks<240)requestAnimationFrame(scan);
  };
  requestAnimationFrame(scan);
 });
 await touch("touchStart",160,532);
 for(const x of [197,221,242,267,290,316,344,361]){await touch("touchMove",x,532);await phone.waitForTimeout(34);}
 await touch("touchMove",175,490);
 await phone.waitForTimeout(110);
 await touch("touchMove",135,438);await phone.waitForTimeout(90);
 await touch("touchMove",123,367);
 const markerEnd=await marker(phone).evaluate(n=>{const m=new DOMMatrix(getComputedStyle(n).transform);return [m.m41+16,m.m42+16]});
 assert.deepEqual(markerEnd,[123,367]);
 await touch("touchEnd");
 await waitForState(phone,"pinned");
 const fs=await phone.evaluate(()=>window.chaseFrames.filter((a,i,s)=>a.state==="following"&&i>0&&s[i-1].state==="following"));
 let max=0,moves=0;for(let i=1;i<fs.length;i++){
  const d=Math.hypot(fs[i].x-fs[i-1].x,fs[i].y-fs[i-1].y);max=Math.max(max,d);if(d>.05)moves++;
 }
 assert(moves>=12);assert(max<=28,"cannot teleport during changes of direction");
 assert.equal(await phone.evaluate(()=>window.scrollY),0);
 console.log("PASS: U-turn and diagonal, exact marker, native frame motion",JSON.stringify({sampled:fs.length,moving:moves,peakPx:max}));
 await phone.close();

 const desktop=await browser.newPage({viewport:{width:820,height:760}});
 await desktop.goto(url);await pet(desktop).waitFor();
 await desktop.mouse.move(170,240);await waitForState(desktop,"following");
 assert.equal(await markerIsVisible(desktop),false);
 await desktop.mouse.down();await desktop.mouse.move(202,260,{steps:3});
 assert.equal(await markerIsVisible(desktop),true);
 await desktop.mouse.up();assert.equal(await markerIsVisible(desktop),false);
 console.log("PASS: toque e scroll nativos, gesto travado, mira só no arraste, patada, repouso vivo e retorno sem teleporte.");
}finally{
 await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
