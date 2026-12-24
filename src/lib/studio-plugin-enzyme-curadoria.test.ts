import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { expect, it } from "vitest";
import evidence from "../../plugins/curadoria-enzyme-20261222.json";
import registry from "../../plugins/catalog.json";
import { getStudioPluginCards, parseStudioPluginRegistry } from "./studio-plugin-catalog";
import { inspectRbxmx } from "./capabilities/rbxmx-inspection";
import { checkPublicationFormat, publicationStaticAudit } from "./capabilities/publication-format";

const sha = (value: Buffer | string) => createHash("sha256").update(value).digest("hex");

async function packageContents() {
  const plugin = parseStudioPluginRegistry(registry).find(({ slug }) => slug === evidence.slug);
  if (!plugin) throw new Error("O catálogo não contém Enzyme.");
  const href = "/downloads/studio-plugins/sad-civilian-enzyme-1.0.0.zip";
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
    const contents = inflateRawSync(data.subarray(start, start + compressedBytes), { maxOutputLength: 100_000 });
    expect(contents.length).toBe(data.readUInt32LE(offset + 22));
    files.set(name, contents);
    offset = start + compressedBytes;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return { files, plugin };
}

it("preserva o pacote original, a revisão, a licença e a atribuição do Enzyme", async () => {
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
  expect("sha256:" + sha(xml)).toBe(evidence.releaseDigest);
  expect(sha(license)).toBe(plugin.package.licenseSha256);
  expect(license.toString("utf8")).toContain("Copyright (c) 2026 SadCivilian");
});

it("inspeciona o XML e preserva a fonte revisada sem execução no Studio", async () => {
  const { files, plugin } = await packageContents();
  const xml = files.get(plugin.artifact.file)?.toString("utf8");
  if (!xml) throw new Error("XML não encontrado.");
  const code: string[] = [];
  expect(inspectRbxmx(xml, (source) => code.push(source))).toHaveLength(evidence.inspectedLines);
  expect(code).toHaveLength(evidence.scripts);
  const normalized = code[0]?.split(/\r?\n/).map((line) => line.replace(/[ \t]+$/, "")).join("\n").trimEnd() + "\n";
  expect(sha(normalized)).toBe(evidence.normalizedSourceSha256);
  expect(normalized).toContain('string.split(container.Source, "\\n")');
  expect(normalized).not.toMatch(/\.Source\s*=|:UpdateSourceAsync\s*\(|\b(?:require|loadstring)\s*\(|\bHttpService\b|:RequestAsync\s*\(|:PromptPublish/);
  expect(evidence.thirdPartyCode).toEqual([]);
  expect(evidence.studio).toBe("not-tested");
  expect(evidence.antivirus).toBe("not-run");
  const input = [...files].map(([path, content]) => ({ path, content: content.toString("utf8") }));
  expect(checkPublicationFormat("plugin", input)).toEqual({ ok: true, format: "Roblox RBXMX" });
  const audit = publicationStaticAudit("plugin", input);
  expect(audit.status).toBe("no-static-indicators");
  expect(audit.findings).toEqual([]);
});
