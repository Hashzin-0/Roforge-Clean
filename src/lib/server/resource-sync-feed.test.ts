import {existsSync as legacyVaultExists} from "node:fs";
import {createHash} from "node:crypto";
import {NextRequest} from "next/server";
import {expect,it,vi} from "vitest";
vi.mock("next/cache",()=>({unstable_cache:(callback:(...args:unknown[])=>unknown)=>callback}));
import {GET as manifest} from "./api-route-handlers/v3/resource-sync/route";
import {GET as note} from "./api-route-handlers/v3/resource-sync/file/route";
import {syncResourceKey} from "./resource-sync-feed";

const url="https://roforge.test/api/v3/resource-sync";
it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("Doom publica as notas integrais e confiáveis em páginas da mesma revisão",async()=>{
 const first=await manifest(new NextRequest(url+"?kind=vault&slug=doom"));
 const second=await manifest(new NextRequest(url+"?kind=vault&slug=doom&page=2"));
 expect(first.status).toBe(200);
 expect(second.status).toBe(200);
 const a=await first.json(),b=await second.json();
 expect(a).toMatchObject({schemaVersion:1,resource:{kind:"vault",slug:"doom"},page:1});
 expect(a.files).toHaveLength(100);
 expect(a.revision).toMatch(/^[a-f0-9]{64}$/);
 expect(b.revision).toBe(a.revision);
 const files=[...a.files,...b.files];
 expect(files.length).toBeGreaterThanOrEqual(176);
 expect(new Set(files.map(x=>x.path)).size).toBe(files.length);
 expect(files.every(x=>x.path.startsWith("24 Catalogo/Cofres integrados/")&&!x.path.includes(".obsidian"))).toBe(true);
 const firstFile=files[0];
 const download=await note(new NextRequest(new URL(firstFile.url,url)));
 expect(download.status).toBe(200);
 expect(download.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
 const bytes=Buffer.from(await download.arrayBuffer());
 expect(bytes).toHaveLength(firstFile.bytes);
 expect(createHash("sha256").update(bytes).digest("hex")).toBe(firstFile.sha256);
},30_000);

it("não expõe conteúdo legado, configuração ou instruções executáveis",async()=>{
 expect(syncResourceKey(new URLSearchParams("kind=skill&kind=vault&slug=doom"))).toBeNull();
 expect((await manifest(new NextRequest(url+"?kind=vault&slug=vanta-v2-5"))).status).toBe(404);
 for(const path of ["../manifest.json",".obsidian/plugins/x/main.js","00 Start Here/Home.md","24 Catalogo/Cofres integrados/mintcodes-manual-roblox/.obsidian/config.txt"]){
  expect((await note(new NextRequest(url+"/file?kind=vault&slug=doom&path="+encodeURIComponent(path)))).status).toBe(404);
 }
 const r=await manifest(new NextRequest(url+"?kind=skill&slug=3d-interactive-ui"));
 expect(r.status).toBe(200);
 expect((await r.json()).files.map((x:{path:string})=>x.path)).toEqual(["SKILL.referencia.md"]);
});
