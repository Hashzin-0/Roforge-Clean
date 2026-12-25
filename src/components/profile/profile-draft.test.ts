import {describe,expect,it} from "vitest";
import {ProfileInput} from "@/lib/community/schema";
import {profileDraftUpdate,profileWritePath} from "./profile-draft";

const owner={institutional:false,username:"conta-pessoal",can_assign_admin:true,can_transfer:true};
const draft={
 name:"Dono da conta",bio:"",banner:"",avatar:"https://images.example.test/avatar.png",links:[{label:" ",url:" "}],
 assignedAdmin:"",adminCanTransfer:false,transferEmail:"member@example.test",
};

describe("profile form and image routing",()=>{
 it("reproduces the 400 in the former owner payload and sends only personal fields now",()=>{
  expect(ProfileInput.safeParse({display_name:draft.name,bio:"",banner_url:null,links:[],assigned_admin_id:null,assigned_admin_can_transfer:false}).success).toBe(false);
  const own=profileDraftUpdate(owner,draft);
  expect(own.path).toBe("/api/v1/community/profiles/me");
  expect(own.body).toEqual({display_name:draft.name,bio:"",banner_url:null,links:[]});
  expect(ProfileInput.safeParse(own.body).success).toBe(true);
  expect(profileWritePath(owner)).toBe(own.path);
 });
 it("retains allowed controls only on the institutional route",()=>{
  const partner={...owner,institutional:true,username:"parceiro"};
  expect(profileWritePath(partner)).toBe("/api/v1/community/profiles/parceiro");
  expect(profileDraftUpdate(partner,draft).body).toMatchObject({avatar_url:draft.avatar,assigned_admin_id:null,assigned_admin_can_transfer:false,transfer_email:draft.transferEmail});
  expect(profileDraftUpdate({...partner,can_assign_admin:false,can_transfer:false},draft).body).not.toHaveProperty("assigned_admin_id");
 });
 it("ignores only completely empty link rows and explains incomplete or invalid links",()=>{
  expect(profileDraftUpdate(owner,{...draft,links:[...draft.links,{label:" Portfólio ",url:" https://example.test "}]}).body.links).toEqual([{label:"Portfólio",url:"https://example.test"}]);
  expect(()=>profileDraftUpdate(owner,{...draft,links:[{label:"Portfólio",url:""}]})).toThrow("Complete o nome e a URL");
  expect(()=>profileDraftUpdate(owner,{...draft,links:[{label:"Portfólio",url:"http://example.test"}]})).toThrow("HTTPS");
 });
});
