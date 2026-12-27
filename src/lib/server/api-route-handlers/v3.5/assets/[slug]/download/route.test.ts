import { describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { GET } from "./route";
describe("v3.5 download de assets autorizados", () => {
  it("serve o arquivo original no catálogo com attachment seguro", async () => {
    const response = await GET(new NextRequest("http://localhost/api/v3.5/assets/npcmotion-a-person-throwing-something/download"),
      { params: Promise.resolve({ slug: "npcmotion-a-person-throwing-something" }) });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toContain("a-person-throwing-something.rbxmx");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect((await response.arrayBuffer()).byteLength).toBe(709755);
  });
  it("serve os novos ZIP e RAR realmente importados, com cabeçalhos de attachment", async () => {
    for(const [slug,size,extension] of [
      ["shuriken-meadow-sky-islands",1963368,"zip"],
      ["gvesster-free-icon-pack-v3-1-basic",6372630,"zip"],
      ["gfxcomet-blade-ball-stats-2",51317,"zip"],
      ["tree-pack-upload",7553570,"rar"]
    ] as const){
      const response=await GET(new NextRequest("http://localhost/api/v3.5/assets/"+slug+"/download"),{params:Promise.resolve({slug})});
      expect(response.status).toBe(200);
      expect(response.headers.get("content-disposition")).toContain(slug+"."+extension);
      expect(response.headers.get("x-content-type-options")).toBe("nosniff");
      expect(response.headers.get("content-length")).toBe(String(size));
      expect((await response.arrayBuffer()).byteLength).toBe(size);
    }
  });
  it("disponibiliza RBXMs encapsulados e ambos os ZIPs grandes por streaming",async()=>{
    for(const [slug,part,size,name] of [
      ["rewards-roblox-system","",5502,"rewards-roblox-system.zip"],
      ["r15-movement-system-upload","",243637,"r15-movement-system-upload.zip"],
      ["stylized-tree-upload","?part=1",69388171,"stylized-tree-part-01.zip"],
      ["stylized-tree-upload","?part=2",59939069,"stylized-tree-part-02.zip"]
    ] as const){
      const url="http://localhost/api/v3.5/assets/"+slug+"/download"+part;
      const response=await GET(new NextRequest(url),{params:Promise.resolve({slug})});
      expect(response.status).toBe(200);
      expect(response.headers.get("content-disposition")).toContain(name);
      expect(response.headers.get("content-length")).toBe(String(size));
      expect(response.headers.get("content-type")).toBe("application/zip");
      if(size>32_000_000){
        const reader=response.body!.getReader();
        const first=await reader.read();
        expect(first.done).toBe(false);
        expect(first.value!.byteLength).toBeGreaterThan(0);
        await reader.cancel();
      }else{
        expect((await response.arrayBuffer()).byteLength).toBe(size);
      }
    }
  });
  it("rejeita parâmetros de parte inválidos",async()=>{
    for(const query of ["?part=0","?part=3","?part=../x","?part=1&part=2","?unknown=1"]){
      const slug="stylized-tree-upload";
      const response=await GET(new NextRequest("http://localhost/api/v3.5/assets/"+slug+"/download"+query),{params:Promise.resolve({slug})});
      expect(response.status).toBe(400);
    }
  });
  it("não permite downloads de slugs desconhecidos", async () => {
    const response = await GET(new NextRequest("http://localhost/api/v3.5/assets/unknown/download"),
      { params: Promise.resolve({ slug: "unknown" }) });
    expect(response.status).toBe(404);
  });
});

it("recusa um ZIP truncado sem enviar um anexo", async () => {
  const catalog = await import("@/lib/resource-catalog");
  const slug = "kenney-racing-2d";
  const entry = await catalog.getAssetEntry(slug);
  if (!entry?.sizeBytes) throw new Error("Pacote ausente");
  const mock = vi.spyOn(catalog, "getAssetEntry").mockResolvedValueOnce({
    ...entry, sizeBytes: entry.sizeBytes + 1
  });
  try {
    const response = await GET(new NextRequest("http://localhost/api/v3.5/assets/"+slug+"/download"),
      {params: Promise.resolve({slug})});
    expect(response.status).toBe(503);
    expect(response.headers.has("content-disposition")).toBe(false);
  } finally {
    mock.mockRestore();
  }
});

it("serve a prévia e o SVG original individual sem devolver o ZIP",async()=>{
  const slug="svg-fca4414435bfa4d530826139";
  const get=(query:string)=>GET(new NextRequest("http://localhost/api/v3.5/assets/"+slug+"/download"+query),
    {params:Promise.resolve({slug})});
  for(const query of ["","?preview=1"]){
    const response=await get(query);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toContain(query?"inline":"attachment");
    expect(response.headers.get("content-type")).toBe("image/svg+xml");
    const svg=await response.text();
    expect(svg.startsWith("<svg ")).toBe(true);
    expect(createHash("sha256").update(svg).digest("hex")).toBe(
      "fca4414435bfa4d53082613986c7985e11caa3b4c18900446d81274a8f16efd2"
    );
  }
  expect((await get("?part=2")).status).toBe(400);
});

it("mantém texturas no ZIP do modelo e as incorpora na prévia GLB",async()=>{
 const {getAssetIndex}=await import("@/lib/resource-catalog");
 const model=(await getAssetIndex("3d")).find(x=>x.remote?.provider==="member"&&x.remote.textures?.length);
 if(!model?.remote||model.remote.provider!=="member")throw Error("Modelo ausente");
 const slug=model.slug;
 const get=(query:string)=>GET(new NextRequest("http://localhost/api/v3.5/assets/"+slug+"/download"+query),
   {params:Promise.resolve({slug})});
 const response=await get("");
 expect(response.status).toBe(200);
 const zip=Buffer.from(await response.arrayBuffer());
 const {readAssetMember}=await import("@/lib/server/asset-member");
 expect(zip.readUInt32LE(0)).toBe(0x04034b50);
 expect(zip.includes("model.glb")).toBe(true);
 expect(zip.includes(await readAssetMember(model.remote))).toBe(true);
 for(const texture of model.remote.textures??[]){
  if(texture.method!==0&&texture.method!==8)throw Error("Método ZIP inválido");
  expect(zip.includes(texture.name)).toBe(true);
  expect(zip.includes(await readAssetMember({...texture,provider:"member",method:texture.method}))).toBe(true);
 }
 const glb=Buffer.from(await (await get("?preview=1")).arrayBuffer());
 expect(glb.subarray(0,4).toString()).toBe("glTF");
 expect(glb.readUInt32LE(8)).toBe(glb.length);
 expect(glb.includes("data:image/png;base64,")).toBe(true);
});

it("entrega áudio OGG individual pelo catálogo com a mesma gravação na prévia",async()=>{
 const {getAssetIndex}=await import("@/lib/resource-catalog");
 const sound=(await getAssetIndex("sfx")).find(item=>item.title==="wood breaking 02"&&item.author==="rubberduck"&&item.format==="OGG");
 if(!sound?.previewUrl)throw Error("Áudio ausente");
 const slug=sound.slug;
 const get=(path:string)=>GET(new NextRequest("http://localhost"+path),{params:Promise.resolve({slug})});
 const file=await get("/api/v3.5/assets/"+slug+"/download");
 const bytes=Buffer.from(await file.arrayBuffer());
 expect(bytes.subarray(0,4).toString()).toBe("OggS");
 expect(bytes.length).toBe(sound.sizeBytes);
 expect(bytes.equals(Buffer.from(await (await get(sound.previewUrl)).arrayBuffer()))).toBe(true);
});

it("entrega um PNG individual por lote com prévia e hash conferido",async()=>{
 const {getAssetIndex}=await import("@/lib/resource-catalog");
 const {createHash}=await import("node:crypto");
 const items=await getAssetIndex();
 for(const batch of ["art01","art02","art03"]){
  const item=items.find(x=>x.remote?.provider==="member"&&x.remote.path.includes("/oga-art/"+batch));
  if(item?.remote?.provider!=="member"||!item.previewUrl)throw Error("PNG ausente");
  const slug=item.slug;
  for(const path of [item.previewUrl,"/api/v3.5/assets/"+slug+"/download"]){
   const result=await GET(new NextRequest("http://localhost"+path),{params:Promise.resolve({slug})});
   expect(result.headers.get("content-type")).toBe("image/png");
   expect(createHash("sha256").update(Buffer.from(await result.arrayBuffer())).digest("hex")).toBe(item.remote.sha256);
  }
 }
});

it("baixa o FBX original de um modelo Quaternius com a assinatura e o hash corretos",async()=>{
 const {getAssetIndex}=await import("@/lib/resource-catalog");
 const {createHash}=await import("node:crypto");
 const item=(await getAssetIndex("3d")).find(x=>x.remote?.provider==="member"&&x.remote.path.includes("/oga-art/art04"));
 if(item?.remote?.provider!=="member")throw Error("Lote de modelos ausente");
 const slug=item.slug;
 const result=await GET(new NextRequest("http://localhost/api/v3.5/assets/"+slug+"/download"),{params:Promise.resolve({slug})});
 expect(result.status).toBe(200);
 const bytes=Buffer.from(await result.arrayBuffer());
 expect(bytes.subarray(0,18).toString()).toBe("Kaydara FBX Binary");
 expect(createHash("sha256").update(bytes).digest("hex")).toBe(item.remote.sha256);
});
