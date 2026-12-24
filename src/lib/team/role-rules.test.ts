import {describe,it,expect} from "vitest";
import {ROLES,roleRank,isAbove,canManageRole} from "./role-rules";
describe("Roforge staff hierarchy",()=>{
 it("defines total ordering and never allows an equal rank to sanction a sibling",()=>{
  expect(ROLES).toEqual(["reviewer","moderator","admin","owner"]);
  expect(roleRank(null)).toBe(0);
  for(const role of ROLES)expect(isAbove(role,role)).toBe(false);
  expect(isAbove("owner","admin")).toBe(true);
  expect(isAbove("admin","owner")).toBe(false);
  expect(isAbove("moderator","reviewer")).toBe(true);
  expect(isAbove("moderator","moderator")).toBe(false);
  expect(isAbove("reviewer",null)).toBe(true);
 });
 it("only owner can manage admin recruitment; no one can create new owners",()=>{
  expect(canManageRole("owner","admin")).toBe(true);
  expect(canManageRole("admin","admin")).toBe(false);
  expect(canManageRole("admin","reviewer")).toBe(true);
  expect(canManageRole("moderator","reviewer")).toBe(false);
  for(const role of ROLES)expect(canManageRole(role,"owner")).toBe(false);
 });
});

describe("ban aggregation",()=>{
 it("keeps permanent ban even if a shorter ban is added",async()=>{
  const {derivePenaltyState}=await import("./role-rules");
  const future=new Date(Date.now()+6*3600000).toISOString();
  expect(derivePenaltyState([{ends_at:null},{ends_at:future}])).toEqual({permanently_banned:true,banned_until:future});
 });
 it("preserves the longest temporary ban and ignores expiration",async()=>{
  const {derivePenaltyState}=await import("./role-rules");
  const now=Date.parse("2026-12-13T00:00:00Z");
  const long="2027-01-01T00:00:00.000Z";
  const short="2026-12-20T00:00:00.000Z";
  expect(derivePenaltyState([{ends_at:short},{ends_at:long},{ends_at:"2025-01-01T00:00:00Z"}],now).banned_until).toBe(long);
 });
});
