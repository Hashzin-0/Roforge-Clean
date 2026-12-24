import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { expect, it } from "vitest";
import batch from "../../plugins/curadoria-mesh-converter-modelagem-20261222.json";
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

it.each(batch)("preserva XML, autores, licença MIT e os dois arquivos-fonte: $slug", async evidence => {
  const {files, plugin}=await packageContents(evidence);
  expect(Object.keys(evidence.membersSha256).sort()).toEqual([...files.keys()].sort());
  for(const [k,v] of Object.entries(evidence.membersSha256))expect(sha(files.get(k)!)).toBe(v);
  expect(plugin.sourceUrl).toContain(evidence.revision);
  expect(plugin.license).toBe("MIT");
  expect(plugin.review).toBe("static-only");
  expect(plugin.permissions.join(" ")).toContain("remove a peça anterior da hierarquia");
  expect(evidence.ranPlugin).toBe(false);
  expect(evidence.ranStudio).toBe(false);
  const xml=files.get(plugin.artifact.file)!;
  expect(sha(xml)).toBe(plugin.artifact.sha256);
  expect(sha(files.get("LICENSE.txt")!)).toBe(plugin.package.licenseSha256);
  expect(files.get("LICENSE.txt")!.toString()).toContain("MIT License");
  const code: string[]=[];
  inspectRbxmx(xml.toString(), s=>code.push(s));
  expect(code).toHaveLength(2);
  expect(code.map(s=>sha(s.replace(/\r\n/g,"\n").trimEnd())).sort()).toEqual(
    ["init.server.luau","MeshConverter.luau"].map(n=>sha(files.get(n)!.toString().replace(/\r\n/g,"\n").trimEnd())).sort()
  );
  const input=[...files].map(([path,content])=>({path,content:content.toString("utf8")}));
  expect(checkPublicationFormat("plugin",input)).toEqual({ok:true,format:"Roblox RBXMX"});
  expect(publicationStaticAudit("plugin",input).status).toBe("no-static-indicators");
});
