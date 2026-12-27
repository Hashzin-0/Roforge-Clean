import {NextRequest} from "next/server";
import sharp from "sharp";
import {beforeEach,describe,expect,it,vi} from "vitest";

const fixture=vi.hoisted(()=>{
 const item={id:"136ee2bd-bdb4-4e0a-bbcb-dd09325241a8",kind:"comment",body:"",status:"approved"};
 const pending={id:"5a479f89-d73f-4a57-9c2b-a5d03589655f",kind:"comment",body:"",status:"pending"};
 const upload=vi.fn(),sign=vi.fn(),remove=vi.fn(),insert=vi.fn();
 const actor=vi.fn(),role=vi.fn();
 const approved=vi.fn(),byType=vi.fn(),visible=vi.fn();
 const dump=()=>[item,pending].map(row=>({...row,image_path:row.id+".webp"}));
 return {item,pending,dump,upload,sign,remove,insert,actor,role,approved,byType,visible};
});
vi.mock("@/lib/community/resource-keys",async()=>{
 const {z}=await import("zod");
 return {ResourceKey:z.string(),resolveResource:async()=>({author:"Roforge"})};
});
vi.mock("@/lib/server/team-roles",()=>({staffRole:fixture.role}));
vi.mock("@/lib/server/security-access",()=>({restrictWrite:async()=>null}));
vi.mock("@/lib/server/community-phase4-core",async()=>{
 const {NextResponse}=await import("next/server");
 return {actorFrom:fixture.actor,guard:()=>null,answer:(value:unknown,status=200)=>NextResponse.json(value,{status}),
 denied:(error:string,status=400)=>NextResponse.json({error},{status}),adminClient:()=>({
  from:(table:string)=>{
   if(table==="user_privacy_choices")return {select:()=>({eq:()=>({maybeSingle:async()=>({data:{terms_version:"2026-12-13"}})})})};
   if(table==="catalog_author_profiles")return {select:()=>({eq:()=>({maybeSingle:async()=>({data:null})})})};
   let states=["approved"],kind="";
   const query={
    eq:(key:string,value:string)=>{if(key==="status"){states=[value];fixture.approved(value);} if(key==="kind"){kind=value;fixture.byType(value);} return query;},
    in:(key:string,values:string[])=>{expect(key).toBe("status");states=values;fixture.visible(values);return query;},
    order:()=>query,limit:async()=>({data:fixture.dump().filter(x=>states.includes(x.status)&&(!kind||x.kind===kind))}),
   };
   return {select:()=>query,insert:fixture.insert};
  },storage:{from:()=>({upload:fixture.upload,createSignedUrls:fixture.sign,remove:fixture.remove})}
 })};
});
import {GET,POST} from "./route";

const req=(method="GET",payload?:unknown,kind="comment")=>new NextRequest("https://example.com/api/v3/catalog/interactions?key=catalog:skill:sample&kind="+kind,{method,
 ...(payload?{headers:{"content-type":"application/json"},body:JSON.stringify(payload)}:{})});
const image=async()=>({mediaType:"image/png",content:(await sharp({create:{width:2,height:2,channels:3,background:"red"}}).png().toBuffer()).toString("base64")});
beforeEach(()=>{
 vi.clearAllMocks();
 fixture.actor.mockResolvedValue(null);fixture.role.mockResolvedValue(null);
 fixture.upload.mockResolvedValue({});fixture.insert.mockResolvedValue({});
 fixture.sign.mockImplementation(async(paths:string[])=>({data:paths.map(path=>({path,signedUrl:"https://example.com/signed/"+path}))}));
});
describe("catalog conversation media and visibility",()=>{
 it("lists and signs approved attachments only for anonymous readers",async()=>{
  const response=await GET(req()),data=await response.json();
  expect(data.items).toEqual([expect.objectContaining({id:fixture.item.id,image_available:true})]);
  expect(data.items[0]).not.toHaveProperty("image_path");
  expect(fixture.sign).toHaveBeenCalledWith([fixture.item.id+".webp"],600);
  expect(fixture.byType).toHaveBeenCalledWith("comment");
 });
 it("also signs pending images for moderators and filters other subtabs",async()=>{
  fixture.actor.mockResolvedValue({id:"admin"});fixture.role.mockResolvedValue("admin");
  const response=await GET(req());
  expect((await response.json()).items).toHaveLength(2);
  expect(fixture.visible).toHaveBeenCalledWith(["pending","approved"]);
  const other=await GET(req("GET",undefined,"request"));
  expect((await other.json()).items).toHaveLength(0);
 });
 it("uploads image-only comments as decoded WebP, never before authorization",async()=>{
  const payload={kind:"comment",body:"",image:await image()};
  expect((await POST(req("POST",payload))).status).toBe(401);
  expect(fixture.upload).not.toHaveBeenCalled();
  fixture.actor.mockResolvedValue({id:"contributor"});
  expect((await POST(req("POST",payload))).status).toBe(201);
  const [path,bytes,opts]=fixture.upload.mock.calls[0];
  expect(await sharp(bytes).metadata()).toMatchObject({format:"webp"});
  expect(opts).toMatchObject({upsert:false,contentType:"image/webp"});
  expect(fixture.insert).toHaveBeenCalledWith(expect.objectContaining({author_id:"contributor",image_path:path,kind:"comment"}));
 });
 it("refuses images in other subtabs and cleans up Storage on a failed insert",async()=>{
  fixture.actor.mockResolvedValue({id:"contributor"});
  const media=await image();
  expect((await POST(req("POST",{kind:"feedback",body:"Bom",image:media}))).status).toBe(400);
  expect(fixture.upload).not.toHaveBeenCalled();
  fixture.insert.mockResolvedValueOnce({error:true});
  expect((await POST(req("POST",{kind:"comment",body:"Foto do teste",image:media}))).status).toBe(503);
  expect(fixture.remove).toHaveBeenCalledWith([fixture.upload.mock.calls[0][0]]);
 });
});
