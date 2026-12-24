import {describe,expect,it} from "vitest";
import {canManageInstitutionalProfile,canTransferInstitutionalProfile,slugifyAuthor} from "./author-profile-api";

describe("institutional author profile access",()=>{
 it("limits Roforge administration and keeps its account non-transferable",()=>{
  expect(canManageInstitutionalProfile("roforge","owner","owner-id",null)).toBe(true);
  expect(canManageInstitutionalProfile("roforge","admin","admin-id",{assigned_admin_id:"admin-id"})).toBe(false);
  expect(canTransferInstitutionalProfile("roforge","owner","owner-id",null)).toBe(false);
 });
 it("lets owners moderate all other author profiles",()=>{
  expect(canManageInstitutionalProfile("partner","owner","owner-id",null)).toBe(true);
  expect(canTransferInstitutionalProfile("partner","owner","owner-id",null)).toBe(true);
 });
 it("lets only the specifically assigned admin moderate a profile",()=>{
  expect(canManageInstitutionalProfile("partner","admin","assigned-admin",{assigned_admin_id:"assigned-admin"})).toBe(true);
  expect(canManageInstitutionalProfile("partner","admin","other-admin",{assigned_admin_id:"assigned-admin"})).toBe(false);
  expect(canTransferInstitutionalProfile("partner","admin","assigned-admin",{assigned_admin_id:"assigned-admin",assigned_admin_can_transfer:true})).toBe(true);
  expect(canTransferInstitutionalProfile("partner","admin","other-admin",{assigned_admin_id:"assigned-admin",assigned_admin_can_transfer:true})).toBe(false);
  expect(canTransferInstitutionalProfile("partner","admin","assigned-admin",{assigned_admin_id:"assigned-admin",assigned_admin_can_transfer:false})).toBe(false);
 });
 it("lets the linked author manage their own profile",()=>{
  expect(canManageInstitutionalProfile("partner",null,"author-id",{owner_user_id:"author-id"})).toBe(true);
  expect(canTransferInstitutionalProfile("partner",null,"author-id",{owner_user_id:"author-id"})).toBe(false);
 });
 it("creates stable, accent-free profile slugs",()=>{
  expect(slugifyAuthor("Roforge")).toBe("roforge");
  expect(slugifyAuthor("João da Silva")).toBe("joao-da-silva");
 });
});
