import {describe,expect,it} from "vitest";
import {catalogCarousels,highestCommunityHype,hydrateCatalogCarousels,indexCatalogCarousels,materializeCatalogCarousels,readIndexedCarousels,normalizeCatalogTerm,validCarouselId} from "./catalog-carousel-groups";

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

describe("reusable carousel index",()=>{
 it("reads bounded windows with live projection instead of rebuilding groups",()=>{
  const records=Array.from({length:19},(_,i)=>({title:`Sprite ${i}`,categories:["2d"],tags:["pixel"]}));
  const rows=indexCatalogCarousels("assets",records);
  let projections=0,available=true;
  const project=(record:Fixture)=>{
   projections++;
   return {...preview(record),availability:available?"available" as const:"development" as const};
  };
  const initial=readIndexedCarousels(rows,project);
  expect(initial.map(row=>[row.id,row.page.total,row.page.nextOffset])).toEqual([["2d",19,6],["voxel-pixel",19,6]]);
  expect(projections).toBe(12);
  available=false;
  const tail=readIndexedCarousels(rows,project,{id:"2d",offset:18})[0];
  expect(tail.page.items).toEqual([{...preview(records[18]),availability:"development"}]);
  expect(tail.page.nextOffset).toBeNull();
  expect(projections).toBe(13);
 });
 it("keeps alphabetical variants isolated from default order and applies the query before pagination",()=>{
  const records=[{title:"C",tags:["R6"],author:"Bê"},{title:"B",tags:["R6"],author:"Outro"},{title:"A",tags:["R6"],author:"Bê"},{title:"Sem tema",author:"Bê"}];
  const rows=indexCatalogCarousels("skills",records);
  const read=(query:string,alphabetical=false,descending=false,id="r6")=>readIndexedCarousels(rows,preview,{query,alphabetical,descending,id})[0].page.items.map(x=>x.title);
  expect(read("be",true)).toEqual(["A","C"]);
  expect(read("be",true,true)).toEqual(["C","A"]);
  expect(read("")).toEqual(["C","B","A"]);
  expect(read("be",true,false,"other")).toEqual(["Sem tema"]);
 });
});

describe("build-time carousel memberships",()=>{
 it("round-trips canonical row order and windows without classifying on read",()=>{
  const fixtures=[
   {slug:"box",title:"Cubos",categories:["3d"],tags:["low poly"]},
   {slug:"sprite",title:"Ícone",categories:["2d"],tags:["voxel"]},
   {slug:"other",title:"Sem tema"},
  ];
  const snapshot=JSON.parse(JSON.stringify(materializeCatalogCarousels("assets",fixtures)));
  // No metadata used for grouping is present during hydration.
  const projected=fixtures.map(({slug,title})=>({slug,title}));
  const rows=hydrateCatalogCarousels("assets",snapshot,new Map(projected.map(item=>[item.slug,item])));
  expect(rows).toBeDefined();
  expect(readIndexedCarousels(rows!,preview)).toEqual(catalogCarousels("assets",fixtures,preview));
 });
 it("rejects wrong themes or incomplete and duplicate memberships",()=>{
  const item={slug:"rig",title:"R15"};
  const records=new Map([[item.slug,item]]);
  const snapshot=materializeCatalogCarousels("skills",[item]);
  const r15=snapshot.rows.find(row=>row.id==="r15")!;
  r15.positions.push(0);
  expect(hydrateCatalogCarousels("skills",snapshot,records)).toBeUndefined();
  r15.positions.length=0;
  expect(hydrateCatalogCarousels("skills",snapshot,records)).toBeUndefined();
  r15.positions.push(0);
  r15.id="different";
  expect(hydrateCatalogCarousels("skills",snapshot,records)).toBeUndefined();
 });
});
