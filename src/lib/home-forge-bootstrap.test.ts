import {test} from "vitest";
import assert from "node:assert/strict";
import {runInNewContext} from "node:vm";
import {VISUAL_EXPERIENCE_BOOTSTRAP,VISUAL_EXPERIENCE_KEY} from "./visual-experience";
function boot(preferences:unknown=null,opts:{reduced?:boolean;path?:string;hash?:string;motion?:boolean}={}){
 const dataset:Record<string,string>={},timers:Array<()=>void>=[];
 const root={dataset,style:{removeProperty:()=>{}}};
 runInNewContext(VISUAL_EXPERIENCE_BOOTSTRAP,{
  localStorage:{getItem:(key:string)=>key===VISUAL_EXPERIENCE_KEY?JSON.stringify(preferences):JSON.stringify({motion:opts.motion??true})},
  matchMedia:()=>({matches:opts.reduced??false}),
  document:{documentElement:root},location:{pathname:opts.path??"/",hash:opts.hash??""},
  setTimeout:(fn:()=>void)=>{timers.push(fn);},
 });
 return {dataset,timers};
}
test("only the home with both cinematic and atmosphere enabled starts the intro",()=>{
 assert.equal(boot().dataset.forgeIntro,"on");
 assert.equal(boot(null,{path:"/catalogo"}).dataset.forgeIntro,undefined);
 assert.equal(boot(null,{hash:"#estudio"}).dataset.forgeIntro,undefined);
 assert.equal(boot(null,{reduced:true}).dataset.forgeIntro,undefined);
 assert.equal(boot(null,{motion:false}).dataset.forgeIntro,undefined);
 assert.equal(boot({version:1,mode:"light",overrides:{}}).dataset.forgeIntro,undefined);
 assert.equal(boot({version:1,mode:"full",overrides:{ambientScene:false}}).dataset.forgeIntro,undefined);
 assert.equal(boot({version:1,mode:"balanced",overrides:{ambientScene:true,cinematicIntro:true}}).dataset.forgeIntro,"on");
});
test("the prepaint gate fails open if the component never hydrates",()=>{
 const {dataset,timers}=boot();assert.equal(timers.length,1);timers[0]();assert.equal(dataset.forgeIntro,"off");
});
