import {describe,expect,it} from "vitest";
import {catalogCarousels,highestCommunityHype,normalizeCatalogTerm,validCarouselId} from "./catalog-carousel-groups";

type Fixture={title:string;categories?:string[];tags?:string[];category?:string;author?:string};
const preview=(row:Fixture)=>({title:row.title,href:"/"+row.title});
const shelf=(fixtures:Fixture[],id:string,offset=0)=>catalogCarousels("assets",fixtures,preview,{id,offset})[0];

describe("catalogue carousels",()=>{
 it("finds complete groups, not just the first general catalogue page",()=>{
  const records=[...Array.from({length:30},(_,i)=>({title:"Mapa "+i,categories:["maps"]})),{title:"Castelo poligonal",categories:["3d"],tags:["low-poly"]}];
  const grouped=catalogCarousels("assets",records,preview);
  expect(grouped.map(x=>x.id)).toEqual(["3d","low-poly","maps"]);
  expect(grouped[1].page.items[0].title).toBe("Castelo poligonal");
 });
 it("paginates within one thematic row and reports the real total",()=>{
  const records=Array.from({length:17},(_,i)=>({title:"Sprite "+i,categories:["2d"],tags:i%2===0?["pixel-art"]:[]}));
  expect(shelf(records,"voxel-pixel").page).toMatchObject({total:9,nextOffset:6});
  expect(shelf(records,"voxel-pixel",6).page).toEqual({total:9,nextOffset:null,items:[12,14,16].map(i=>preview({title:"Sprite "+i}))});
  expect(shelf(records,"2d",12).page).toMatchObject({total:17,nextOffset:null,items:records.slice(12).map(preview)});
 });
 it("recognizes rig, animation and UI metadata and keeps otherwise unclassified items",()=>{
  const grouped=catalogCarousels("skills",[{title:"Animação R-15",tags:["rig"]},{title:"R6: gestos"},{title:"Kit",category:"UI/UX"},{title:"Oficina"}],preview);
  expect(grouped.map(x=>x.id)).toEqual(["ui-ux","r6","r15","animation","other"]);
  expect(grouped.at(-1)?.page.items.map(x=>x.title)).toEqual(["Oficina"]);
 });
 it("filters by accent-insensitive metadata, preserves ordering and validates shelf IDs",()=>{
  const grouped=catalogCarousels("skills",[{title:"Z",tags:["UI"],author:"João"},{title:"A",tags:["UI"],author:"João"},{title:"C",tags:["UI"]}],preview,{query:"joao",alphabetical:true});
  expect(grouped[0].page.items.map(x=>x.title)).toEqual(["A","Z"]);
  expect(normalizeCatalogTerm("Animação R-15")).toBe("animacao r 15");
  expect(validCarouselId("skills","low-poly")).toBe(false);
 });
 it("ranks measured community hype without turning unknowns or zero into trending",()=>{
  const rows=[{id:"a",metrics:{hypes:2}},{id:"b",metrics:{hypes:0}},{id:"c"},{id:"d",metrics:{hypes:5}}];
  expect(highestCommunityHype(rows).map(x=>x.id)).toEqual(["d","a"]);
  expect(rows.map(x=>x.id)).toEqual(["a","b","c","d"]);
 });
});
