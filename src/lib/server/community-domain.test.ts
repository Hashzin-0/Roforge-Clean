import {describe,it,expect} from "vitest";
import {communityAreaAllowed} from "./community-api";
describe("V1 users-only community boundary",()=>{
 it("exposes only identity, follows, and notifications",()=>{
  for(const a of ["profiles","follows","notifications","collections","collection-items","collection-follows"])expect(communityAreaAllowed("v1",a)).toBe(true);
  for(const a of ["reviews","rankings","mine","submissions","evidence-precheck","moderation","thread","watches"])expect(communityAreaAllowed("v1",a)).toBe(false);
 });
 it("keeps catalog interactions on V3 and V3.5",()=>{
  expect(communityAreaAllowed("v3","reviews")).toBe(true);
  expect(communityAreaAllowed("v3.5","reviews")).toBe(true);
 });
});
