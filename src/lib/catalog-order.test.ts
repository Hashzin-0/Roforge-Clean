import {describe,expect,it} from "vitest";
import {compareCatalogItems,type CatalogSort} from "./catalog-order";
import type {ShelfPreview} from "./catalog-shelf-pagination";

const records:ShelfPreview[]=[
 {title:"Abelha",href:"/a",resourceKey:"catalog:asset:a",metrics:{positive_reviews:8,negative_reviews:3,hypes:1,review_count:11,efficacy:73}},
 {title:"Zebra",href:"/z",resourceKey:"catalog:asset:z",metrics:{positive_reviews:2,negative_reviews:0,hypes:7,review_count:2,efficacy:100}},
 {title:"Máscara",href:"/m",resourceKey:"catalog:asset:m"},
];
const counts={"catalog:asset:a":{downloads:55,usage:2},"catalog:asset:z":{downloads:0,usage:12}};
const ordered=(sort:CatalogSort)=>[...records].sort((a,b)=>compareCatalogItems(a,b,sort,counts,{"/m":3})).map(x=>x.title);
describe("catalog ordering",()=>{
 it("supports both alphabetic directions without changing the original array",()=>{
  expect(ordered("az")).toEqual(["Abelha","Máscara","Zebra"]);
  expect(ordered("za")).toEqual(["Zebra","Máscara","Abelha"]);
  expect(ordered("top")).toEqual(["Abelha","Zebra","Máscara"]);
 });
 it("keeps counts, unavailable measurements and independent feedback distinct",()=>{
  expect(ordered("downloads")).toEqual(["Abelha","Zebra","Máscara"]);
  expect(ordered("usage")).toEqual(["Zebra","Abelha","Máscara"]);
  expect(ordered("likes")).toEqual(["Abelha","Zebra","Máscara"]);
  expect(ordered("reviews")).toEqual(["Zebra","Abelha","Máscara"]);
  expect(ordered("hype")).toEqual(["Zebra","Abelha","Máscara"]);
  expect(ordered("copied")[0]).toBe("Máscara");
 });
});
