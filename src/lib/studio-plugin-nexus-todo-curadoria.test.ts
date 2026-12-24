import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { expect, it } from "vitest";
import evidence from "../../plugins/curadoria-nexus-todo-20261222.json";
import registry from "../../plugins/catalog.json";
import { getStudioPluginCards, parseStudioPluginRegistry } from "./studio-plugin-catalog";
import { inspectRbxmx } from "./capabilities/rbxmx-inspection";
import { checkPublicationFormat, publicationStaticAudit } from "./capabilities/publication-format";

const sha = (value: Buffer | string) => createHash("sha256").update(value).digest("hex");

async function packageContents() {
  const plugin = parseStudioPluginRegistry(registry).find(({ slug }) => slug === evidence.slug);
  if (!plugin) throw new Error("O catálogo não contém Nexus TODO.");
  const href = "/downloads/studio-plugins/nexus-todo-list-studio-1.1.1.zip";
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

it("preserva o pacote original, a revisão, a licença e a atribuição do Nexus TODO", async () => {
  const { files, plugin } = await packageContents();
  expect([...files.keys()].sort()).toEqual([...evidence.includedZipContents].sort());
  expect(plugin.sourceUrl).toContain(evidence.revision);
  expect(plugin.releaseUrl).toBe(evidence.releaseUrl);
  expect(plugin.review).toBe("static-only");
  const xml = files.get(plugin.artifact.file);
  const license = files.get("LICENSE.txt");
  if (!xml || !license) throw new Error("XML ou licença não encontrado.");
  expect(xml.length).toBe(plugin.artifact.bytes);
  expect(sha(xml)).toBe(plugin.artifact.sha256);
  expect(sha(xml)).toBe(evidence.originalXmlSha256);
  expect(sha(license)).toBe(plugin.package.licenseSha256);
  expect(evidence.rights).toHaveLength(4);
  for (const component of evidence.rights) {
    const notice=files.get(component.notice);
    expect(notice?.toString("utf8")).toContain("MIT License");
    expect(sha(notice ?? "")).toBe(component.noticeSha256);
    expect(component.source).toContain(component.revision);
  }
});

it("confere todos os módulos do XML com as revisões de origem e faz auditoria estática", async () => {
  const {files,plugin}=await packageContents();
  const xml=files.get(plugin.artifact.file)?.toString("utf8");
  if(!xml) throw Error("XML ausente");
  const code:string[]=[];
  expect(inspectRbxmx(xml,source=>code.push(source))).toHaveLength(evidence.inspectedLines);
  expect(code).toHaveLength(82);
  const hashes=code.map(source=>sha(source.replace(/\r\n/g,"\n").replace(/\n+$/,""))).sort();
  expect(hashes).toEqual(evidence.sourceHashes.map(s=>s.normalizedSourceSha256).sort());
  const monitor=code.find(s=>s.includes("function ScriptMonitor.Start("));
  expect(monitor).toContain("Service:GetDescendants()");
  expect(monitor).toContain("CoreGui = true");
  expect(code.some(s=>s.includes("Plugin:OpenScript("))).toBe(true);
  expect(code.some(s=>s.includes("HttpService:GenerateGUID("))).toBe(true);
  expect(code.join("\n")).not.toMatch(/\.Source\s*=|:UpdateSourceAsync\s*\(|:RequestAsync\s*\(|:GetAsync\s*\(|:PostAsync\s*\(|loadstring\s*\(|require\s*\(\s*[0-9]/);
  const input = [...files].map(([path, content]) => ({ path, content: content.toString("utf8") }));
  expect(checkPublicationFormat("plugin", input)).toEqual({ ok: true, format: "Roblox RBXMX" });
  const audit = publicationStaticAudit("plugin", input);
  expect(audit.status).toBe("no-static-indicators");
  expect(audit.findings).toEqual([]);
});
