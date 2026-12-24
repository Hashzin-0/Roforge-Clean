import {it,expect} from "vitest";
import {createHash} from "node:crypto";
import {deflateRawSync} from "node:zlib";
import {readAssetMember} from "./asset-member";

it("valida o membro de ZIP remoto com resposta completa ou parcial",async()=>{
 const original=Buffer.from("arquivo de teste");
 const packed=deflateRawSync(original);
 const member={provider:"member" as const,path:"public/assets/files/tests/virtual.zip",method:8 as const,
   bytes:original.length,offset:3,compressed:packed.length,sha256:createHash("sha256").update(original).digest("hex")};
 const full=async()=>new Response(Buffer.concat([Buffer.alloc(3),packed,Buffer.alloc(5)]));
 const partial=async()=>new Response(packed,{status:206,headers:{"Content-Range":"bytes 3-"+(packed.length+2)+"/"+(packed.length+8)}});
 expect(await readAssetMember(member,full)).toEqual(original);
 expect(await readAssetMember(member,partial)).toEqual(original);
 await expect(readAssetMember({...member,sha256:"0".repeat(64)},partial)).rejects.toThrow("SOURCE_MISMATCH");
 await expect(readAssetMember({...member,path:"../secret.zip"},full)).rejects.toThrow("INVALID_MEMBER");
});
