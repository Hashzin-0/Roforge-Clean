import {describe,expect,it,vi} from "vitest";
import {authoredPublications,findBundledAuthor,publicAuthorCatalogIndex} from "./public-author-catalog-index";

const inputs=vi.hoisted(()=>{
 const source={slug:"source",title:"Source",description:"Description",author:"Criador",privatePackage:"not a public field"};
 return {
  catalog:vi.fn(async()=>[{...source,kind:"skill"}]),
  assets:vi.fn(async()=>new Map([["asset",{...source,slug:"asset",author:"Outro"}]])),
  vaults:vi.fn(async()=>[{...source,slug:"vault"}]),
 };
});
vi.mock("@/lib/catalog",()=>({getCatalogGroupingRecords:inputs.catalog}));
vi.mock("@/lib/resource-catalog",()=>({getAssetGroupingRecords:inputs.assets,getVaultGroupingRecords:inputs.vaults}));
vi.mock("@/lib/directives",()=>({getDirectiveIndex:async()=>[]}));
vi.mock("@/lib/jailbreaks",()=>({getJailbreakIndex:()=>[]}));

describe("bounded lookup of bundled public author entries",()=>{
 it("shares one versioned index across requests and returns only matching slugs",async()=>{
  const first=publicAuthorCatalogIndex();
  expect(first).toBe(publicAuthorCatalogIndex());
  expect(await findBundledAuthor("criador")).toBe("Criador");
  expect(await findBundledAuthor("absent")).toBeNull();
  expect(inputs.assets).toHaveBeenCalledOnce();
  const index=await first;
  expect(authoredPublications(index,new Set(["criador"])).map(x=>x.slug)).toEqual(["source","vault"]);
  const entries=authoredPublications(index,new Set(["outro","criador"]));
  expect(entries.map(x=>x.slug)).toEqual(["source","asset","vault"]);
  expect(entries[0]).not.toHaveProperty("privatePackage");
 });
});
