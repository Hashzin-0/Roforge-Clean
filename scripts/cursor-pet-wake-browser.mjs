import assert from "node:assert/strict";
import { createServer } from "node:http";
import { build } from "esbuild";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";

const {chromium}=await import(process.env.ROFORGE_PLAYWRIGHT??"playwright");
const bundle=await build({
 stdin:{contents:`import React from "react";
 import {createRoot} from "react-dom/client";
 import {CursorPetEffect} from "./src/components/cursor-pet";
 createRoot(document.querySelector("#pet")).render(React.createElement(CursorPetEffect,{pet:"orange"}));`,
 resolveDir:process.cwd(),loader:"tsx"},
 bundle:true,jsx:"automatic",write:false,platform:"browser",alias:{"@":resolve("src")},
 plugins:[{name:"defer-test-return",setup(build){
  build.onLoad({filter:/cat-cursor[\/]render-budget\.ts$/},async ({path})=>({
   contents:(await readFile(path,"utf8")).replace("idleSceneReturnMs=12000","idleSceneReturnMs=22000"),
   loader:"ts",
  }));
 }}],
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
const trace=page=>page.evaluate(()=>window.__wakeTrace);
const awaitClip=(page,clip,timeout=24000)=>page.locator(`canvas[data-cursor-pet-state][data-cursor-pet-clip="${clip}"]`).waitFor({timeout});
async function fresh(){
 const page=await browser.newPage({viewport:{width:390,height:760},isMobile:true,hasTouch:true});
 await page.addInitScript(()=>{Math.random=()=>0;});
 await page.goto(url);
 await pet(page).waitFor();
 await page.evaluate(()=>{
  const n=document.querySelector("canvas[data-cursor-pet-state]");
  window.__wakeTrace=[];
  const sample=()=>window.__wakeTrace.push({mode:n.dataset.cursorPetState,clip:n.dataset.cursorPetClip,p:n.style.transform,t:performance.now()});
  sample();new MutationObserver(sample).observe(n,{attributes:true});
 });
 return page;
}
function verifyWake(frames,next){
 const sleep=frames.findIndex(f=>f.clip==="sleep");
 assert(sleep>=0);
 const wake=frames.findIndex((f,i)=>i>sleep&&f.clip==="wake");
 assert(wake>=0);
 const move=frames.findIndex((f,i)=>i>wake&&next(f));
 assert(move>wake);
 const w=frames.slice(wake,move).filter(f=>f.clip==="wake");
 assert(w.length>=12,`visible wake frames: ${w.length}`);
 assert(w.at(-1).t-w[0].t>=2520,`full wake: ${w.at(-1).t-w[0].t}`);
 assert(w.every(f=>f.p===frames[sleep].p),"wake must keep its last painted anchor");
 assert(frames.slice(wake,move).every(f=>!["walk","run","meow","pawLeft","pawRight","pawBoth"].includes(f.clip)));
 assert(frames.slice(0,sleep).some(f=>f.clip==="lieDown"),"silent sleep transition");
 return {ms:Math.round(w.at(-1).t-w[0].t),frames:w.length,anchor:w[0].p};
}
try{
 const control=await fresh();
 await awaitClip(control,"sleep");
 const before=await pet(control).evaluate(n=>n.style.transform);
 const cdp=await control.context().newCDPSession(control);
 const gesture=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y,id:1,radiusX:3,radiusY:3,force:.8}]});
 await gesture("touchStart",336,535);
 await gesture("touchMove",336,390);
 await gesture("touchMove",336,265);
 await gesture("touchEnd");
 await control.waitForFunction(()=>scrollY>30);
 assert.equal(await pet(control).getAttribute("data-cursor-pet-clip"),"sleep");
 assert.equal(await pet(control).evaluate(n=>n.style.transform),before);
 await control.evaluate(()=>scrollTo(0,0));
 await control.getByRole("button",{name:"Catálogo"}).tap();
 await control.locator("button[data-clicked=true]").waitFor();
 await awaitClip(control,"pawLeft",20000);
 console.log("PASS scroll didn't wake; control tap fully woke then resumed chase and paw",verifyWake(await trace(control),f=>f.mode==="following"&&f.clip!=="wake"));
 await control.close();

 const petTouch=await fresh();
 await awaitClip(petTouch,"sleep");
 const point=await petTouch.evaluate(()=>{
  const hit=document.querySelector(".rf-cursor-pet-hit");
  const b=hit.getBoundingClientRect();
  for(let y=Math.max(0,Math.ceil(b.top));y<Math.min(innerHeight,Math.floor(b.bottom));y+=2)
   for(let x=Math.max(0,Math.ceil(b.left));x<Math.min(innerWidth,Math.floor(b.right));x+=2)
    if(document.elementFromPoint(x,y)===hit)return {x,y};
  return null;
 });
 assert(point,"sleeping silhouette visible and interactive");
 await petTouch.touchscreen.tap(point.x,point.y);
 await awaitClip(petTouch,"meow",20000);
 const direct=await trace(petTouch);
 assert(direct.every(f=>!["pawLeft","pawRight","pawBoth"].includes(f.clip)));
 const stamped=verifyWake(direct,f=>f.clip==="meow");
 assert.equal(await pet(petTouch).evaluate(n=>n.style.transform),stamped.anchor);
 console.log("PASS direct touch fully woke and used only stationary native meow",stamped);
 await petTouch.close();

 const passive=await fresh();
 await passive.touchscreen.tap(50,724);
 await waitForState(passive,"pinned",10000);
 await awaitClip(passive,"sleep",18000);
 await passive.waitForFunction(()=>window.__wakeTrace.some(f=>f.mode==="returning"&&f.clip!=="wake"),undefined,{timeout:28000});
 console.log("PASS passive corner return woke fully",verifyWake(await trace(passive),f=>f.mode==="returning"&&f.clip!=="wake"));
 await passive.close();
}catch(err){
 for(const context of browser.contexts())for(const page of context.pages()){
  try{const f=await trace(page);console.error("TRACE",JSON.stringify(f?.filter((x,i)=>!i||x.mode!==f[i-1].mode||x.clip!==f[i-1].clip).slice(-40)));}catch{}
 }
 throw err;
}finally{
 await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
