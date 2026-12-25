import {beforeEach,describe,expect,it,vi} from "vitest";
import {NextRequest,NextResponse} from "next/server";

const m=vi.hoisted(()=>({from:vi.fn(),actor:vi.fn(),upload:vi.fn(),invalidate:vi.fn(),getUrl:vi.fn(),canManage:vi.fn(),role:vi.fn()}));
vi.mock("./community-phase4-core",()=>({
 adminClient:()=>({from:m.from,storage:{from:()=>({upload:m.upload,getPublicUrl:m.getUrl})}}),
 actorFrom:m.actor,answer:(body:unknown)=>NextResponse.json(body),denied:(error:string,status:number)=>NextResponse.json({error},{status}),
}));
vi.mock("./author-profile-api",()=>({canManageInstitutionalProfile:m.canManage,slugifyAuthor:(x:string)=>x.toLowerCase()}));
vi.mock("./catalog-cache-invalidation",()=>({invalidatePublicProfile:m.invalidate}));
vi.mock("./team-roles",()=>({staffRole:m.role}));
vi.mock("./security-access",()=>({restrictWrite:async()=>null}));

import {uploadProfileImage} from "./profile-image-upload";

const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a+XkAAAAASUVORK5CYII=","base64");
const req=(kind="avatar")=>new NextRequest("https://local.example/api/v1/community/profiles/me?kind="+kind,{method:"POST",body:png,headers:{"Content-Type":"image/png"}});
const url="https://images.example.test/updated.png";
beforeEach(()=>{
 vi.resetAllMocks();
 m.actor.mockResolvedValue({id:"owner-id"});m.upload.mockResolvedValue({error:null});
 m.getUrl.mockReturnValue({data:{publicUrl:url}});
});

describe("persisting a profile image",()=>{
 it("stores and saves the personal avatar in one POST, refreshing its actual public username",async()=>{
  const update=vi.fn(),eq=vi.fn(),select=vi.fn(),maybeSingle=vi.fn().mockResolvedValue({data:{username:"own-profile"},error:null});
  m.from.mockReturnValue({update});update.mockReturnValue({eq});eq.mockReturnValue({select});select.mockReturnValue({maybeSingle});
  const response=await uploadProfileImage(req(),"me");
  expect(response.status).toBe(200);expect(await response.json()).toEqual({url});
  expect(m.upload).toHaveBeenCalledWith(expect.stringMatching(/^owner-id\/avatar\/.*\.png$/),png,{contentType:"image/png",upsert:false});
  expect(m.from).toHaveBeenCalledWith("profiles");
  expect(update).toHaveBeenCalledWith({avatar_url:url});
  expect(eq).toHaveBeenCalledWith("id","owner-id");
  expect(m.invalidate.mock.calls).toEqual([["own-profile"],["me"]]);
 });
 it("does not claim success or invalidate when no personal profile row was saved",async()=>{
  m.from.mockReturnValue({update:()=>({eq:()=>({select:()=>({maybeSingle:async()=>({data:null,error:null})})})})});
  const response=await uploadProfileImage(req(),"me");
  expect(response.status).toBe(404);expect(m.invalidate).not.toHaveBeenCalled();
 });
 it("does not upload to an institutional account without permission",async()=>{
  m.from.mockReturnValue({select:()=>({eq:()=>({maybeSingle:async()=>({data:{owner_user_id:"other-id"},error:null})})})});
  m.canManage.mockReturnValue(false);m.role.mockResolvedValue(null);
  const response=await uploadProfileImage(req(),"company");
  expect(response.status).toBe(403);
  expect(m.upload).not.toHaveBeenCalled();
 });
});
