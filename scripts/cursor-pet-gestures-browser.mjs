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
 await touch.goto(url);
 await pet(touch).waitFor();
 await touch.evaluate(()=>{
  window.__petTrace=[];
  const node=document.querySelector("canvas[data-cursor-pet-state]"), aim=document.querySelectorAll("#pet canvas")[1];
  const save=()=>window.__petTrace.push({state:node.dataset.cursorPetState,clip:node.dataset.cursorPetClip,
   rest:node.dataset.cursorPetRest,aim:getComputedStyle(aim).visibility,pos:node.style.transform,y:window.scrollY});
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
 await rest(touch).waitFor({timeout:8000}); // at the pinned point first
 await waitForState(touch,"returning",15000);
 await waitForState(touch,"parked");
 await rest(touch).waitFor({timeout:6000});
 const nativeMoves=await touch.evaluate(()=>window.__petTrace.filter(f=>f.state==="returning").map(f=>f.pos));
 assert(new Set(nativeMoves).size>=3,"return to corner must not teleport");
 const trace=await touch.evaluate(()=>window.__petTrace);
 assert(trace.some(f=>f.state==="parked"&&f.clip==="sit"));
 assert(trace.some(f=>f.state==="parked"&&f.clip==="lieDown"));
 assert(trace.some(f=>f.state==="parked"&&f.clip==="sleep"));
 const drawing=touch.locator(".rf-cursor-pet-hit");
 const first=await drawing.getAttribute("d");
 await touch.waitForFunction(d=>document.querySelector(".rf-cursor-pet-hit").getAttribute("d")!==d,first,{timeout:3500});
 await touch.evaluate(()=>window.scrollTo(0,0));
 await touch.getByRole("button",{name:"Catálogo"}).tap();
 await waitForState(touch,"following");
 assert.equal(await markerIsVisible(touch),false);
 assert.deepEqual(errors,[]);
 await touch.close();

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
