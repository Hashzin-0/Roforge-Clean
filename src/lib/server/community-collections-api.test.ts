import {describe,it,expect} from "vitest";
import {visibleCollection} from "./community-collections-api";
const other={id:"22222222-2222-4222-8222-222222222222",app_metadata:{}};
describe("collection visibility",()=>{
 it("keeps private sets owner-only",()=>{
  const privateSet={owner_id:"11111111-1111-4111-8111-111111111111",visibility:"private" as const};
  expect(visibleCollection(privateSet,null)).toBe(false);
  expect(visibleCollection(privateSet,other)).toBe(false);
  expect(visibleCollection(privateSet,{...other,id:privateSet.owner_id})).toBe(true);
 });
 it("shows public sets in discovery but not unlisted",()=>{
  const x={owner_id:other.id,visibility:"unlisted" as const};
  expect(visibleCollection(x,null,true)).toBe(false);
  expect(visibleCollection(x,null,false)).toBe(true);
  expect(visibleCollection({...x,visibility:"public"},null,true)).toBe(true);
 });
});
