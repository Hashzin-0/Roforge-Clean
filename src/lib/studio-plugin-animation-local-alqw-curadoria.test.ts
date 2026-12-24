import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { expect, it } from "vitest";
import batch from "../../plugins/curadoria-studio-animation-local-alqw-20261222.json";
import registry from "../../plugins/catalog.json";
import { getStudioPluginCards, parseStudioPluginRegistry } from "./studio-plugin-catalog";
import { inspectRbxmx } from "./capabilities/rbxmx-inspection";
import { checkPublicationFormat, publicationStaticAudit } from "./capabilities/publication-format";

const sha = (value: Buffer | string) => createHash("sha256").update(value).digest("hex");

async function packageContents(evidence: (typeof batch)[number]) {
  const plugin = parseStudioPluginRegistry(registry).find(({ slug }) => slug === evidence.slug);
  if (!plugin) throw new Error("Item do lote ausente.");
  const href = "/downloads/studio-plugins/" + plugin.slug + "-" + plugin.version + ".zip";
  expect(getStudioPluginCards().find(({ slug }) => slug === evidence.slug)?.downloadUrl).toBe(href);
  const data = await readFile("public" + href);
  expect(sha(data)).toBe(plugin.package.sha256);
  expect(data.length).toBe(plugin.package.bytes);
  const files = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 < data.length && data.readUInt32LE(offset) === 0x04034b50) {
    const nameLen = data.readUInt16LE(offset + 26);
    const extraLen = data.readUInt16LE(offset + 28);
    const compressedBytes = data.readUInt32LE(offset + 18);
    const name = data.subarray(offset + 30, offset + 30 + nameLen).toString("utf8");
    expect(name).toMatch(/^[A-Za-z0-9_.-]+$/);
    expect(files.has(name)).toBe(false);
    expect(data.readUInt16LE(offset + 6)).toBe(0);
    expect(data.readUInt16LE(offset + 8)).toBe(8);
    const start = offset + 30 + nameLen + extraLen;
    const contents = inflateRawSync(data.subarray(start, start + compressedBytes), { maxOutputLength: 500_000 });
    expect(contents.length).toBe(data.readUInt32LE(offset + 22));
    files.set(name, contents);
    offset = start + compressedBytes;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return { files, plugin };
}

it.each(batch)("confere o pacote reconstruído de fonte primária e os componentes de $slug", async evidence => {
  const {files, plugin}=await packageContents(evidence);
  expect([...files.keys()].sort()).toEqual(evidence.includedZipContents);
  expect(plugin.sourceUrl).toContain(evidence.revision);
  expect(plugin.review).toBe("static-only");
  const xml=files.get(plugin.artifact.file);
  if(!xml) throw Error("XML ausente");
  expect(xml.length).toBe(plugin.artifact.bytes);
  expect(sha(xml)).toBe(plugin.artifact.sha256);
  expect(sha(xml)).toBe(evidence.xmlSha256);
  expect(sha(files.get("LICENSE.txt") ?? "")).toBe(plugin.package.licenseSha256);
  expect(evidence.pinnedSourceUrl).toBe(plugin.sourceUrl);
  expect(evidence.artifactSource).toBe(plugin.releaseUrl);
  expect(evidence.sourceHashes).toHaveLength(19);
  expect(evidence.rights.length).toBe(1);
  for(const r of evidence.rights){
    const notice=files.get(r.notice);
    expect(r.license).toBe(plugin.license);
    expect(r.files).toEqual([plugin.artifact.file]);
    expect(notice?.toString("utf8")).toContain(plugin.license === "MIT" ? "MIT License" : "Apache License");
    expect(sha(notice ?? "")).toBe(r.noticeSha256);
    expect(r.source).toContain(r.revision);
  }
  const code:string[]=[];
  expect(inspectRbxmx(xml.toString("utf8"),s=>code.push(s))).toHaveLength(evidence.inspectedLines);
  expect(code.map(s=>sha(s.replace(/\r\n/g,"\n").replace(/\n+$/,""))).sort()).toEqual(evidence.sourceHashes.map(s=>s.sha256).sort());
  const sources = code.join("\n");
  expect(sources).not.toMatch(/RequestAsync|PostAsync|GetAsync\(|HttpGet|HttpPost|loadstring|LoadAsset|GetObjects|CreateAssetAsync|FireServer|InvokeServer/i);
  expect(sources).not.toMatch(/\.Source\s*=/);
  expect(sources).toContain("Http:JSONEncode");
  expect(sources).toContain("Http:GenerateGUID");
  expect(sources).toContain("script.Parent.AnimationStudio:Clone()");
  expect(sources).toContain("self:_cameraRestore()");
  const input=[...files].map(([path,content])=>({path,content:content.toString("utf8")}));
  expect(checkPublicationFormat("plugin",input)).toEqual({ok:true,format:"Roblox RBXMX"});
  expect(publicationStaticAudit("plugin",input).status).toBe("no-static-indicators");
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("não confunde prévia local com editor de juntas, registra mídia opcional e indexa o Doom",async()=>{
  const record=parseStudioPluginRegistry(registry).find(({slug})=>slug==="alqw-animation-studio");
  expect(record?.notes.join(" ")).toContain("não para editar juntas R6/R15");
  expect(record?.permissions.join(" ")).toContain("Trilhas opcionais com IDs de mídia");
  const note=await readFile("vaults/doom/content/24 Catalogo/Plugin Studio - Animation Studio local.md","utf8");
  const ix=JSON.parse(await readFile("vaults/doom/index.json","utf8")) as {path:string;size:number;kind:string}[];
  expect(ix.filter(r=>r.path==="24 Catalogo/Plugin Studio - Animation Studio local.md")).toEqual([{path:"24 Catalogo/Plugin Studio - Animation Studio local.md",size:Buffer.byteLength(note),kind:"text"}]);
  expect(note).toContain("Nenhum plugin foi instalado ou executado");
});
