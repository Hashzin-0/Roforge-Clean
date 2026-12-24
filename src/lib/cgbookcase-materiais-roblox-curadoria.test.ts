import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect,it } from "vitest";
import batch from "../../assets/curadoria-cgbookcase-materiais-roblox-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha=(v: Buffer)=>createHash("sha256").update(v).digest("hex");

it("conta sete famílias CC0 e somente os canais de PBR compatíveis com Roblox", ()=>{
  expect(batch.items).toHaveLength(7);
  expect(new Set(batch.items.map(x=>x.sourceZipSha256)).size).toBe(7);
  expect(batch.items.every(x=>x.materialSize===384 && x.category==="materials" && x.license==="CC0-1.0")).toBe(true);
  expect(batch.items.filter(x=>x.maps.length===4)).toHaveLength(2);
  expect(batch.items.every(x=>x.maps.find(m=>m.role==="normal")?.colorSpace==="linear OpenGL +Y")).toBe(true);
});
for(const row of batch.items){
  it("entrega prévia, procedência e ZIP: "+row.slug,async ()=>{
    const a=await getAssetEntry(row.slug);
    expect(a?.author).toBe(row.author);
    expect(a?.license).toBe(row.license);
    expect(a?.sourceUrl).toBe(row.sourceUrl);
    expect(a?.categories).toEqual(["materials"]);
    expect(a?.previewUrl).toBe(row.preview);
    expect(sha(await readFile("public"+row.preview))).toBe(row.previewSha256);
    const req=new NextRequest("https://example.test/api/v3.5/assets/"+row.slug+"/download");
    const resp=await assetDownload(req,row.slug);
    expect(resp.status).toBe(200);
    expect(resp.headers.get("content-type")).toBe("application/zip");
    const body=Buffer.from(await resp.arrayBuffer());
    expect(body).toHaveLength(row.bytes);
    expect(sha(body)).toBe(row.sha256);
    for(const p of Object.keys(row.memberSha256))expect(body.includes(Buffer.from(p))).toBe(true);
  });
}
