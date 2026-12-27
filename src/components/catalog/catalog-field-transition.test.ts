import {describe,expect,it} from "vitest";
import {catalogFieldMotion,changedCardFields} from "./catalog-field-transition";
const field=(role:string,value:string)=>({role,value});

describe("catalog category change motion",()=>{
 it("skips identical values and keeps unchanged seals/tags even when their positions change",()=>{
  const old=[field("title","Anterior"),field("reviews","4"),field("seal","Própria"),field("seal","Verificado"),field("tag","3D"),field("tag","Roblox")];
  const current=[field("title","Nova"),field("reviews","4"),field("seal","Verificado"),field("seal","Externa"),field("tag","Roblox"),field("tag","Lua")];
  expect(changedCardFields(old,current)).toEqual([true,false,false,true,false,true]);
 });
 it("does not confuse equal-looking metrics or duplicate tokens",()=>{
  const old=[field("reviews","0"),field("tag","Lua")];
  expect(changedCardFields(old,[field("usage","0"),field("tag","Lua"),field("tag","Lua")])).toEqual([true,false,true]);
 });
 it("does not animate unrelated removed information",()=>{
  expect(changedCardFields([field("seal","Verificado")],[])).toEqual([]);
 });
});

it("dá identidades diferentes aos seis materiais sem deixar transformação no fim",()=>{
 const effects=["title","author","avatar","tag","seal","downloads"].map(catalogFieldMotion);
 expect(new Set(effects.map(effect=>effect.name)).size).toBe(6);
 for(const effect of effects){
  expect(effect.frames.length).toBeGreaterThan(3);
  expect(effect.frames.at(-1)).toMatchObject({clipPath:"none",filter:"none",scale:"1",rotate:"0deg"});
 }
});
