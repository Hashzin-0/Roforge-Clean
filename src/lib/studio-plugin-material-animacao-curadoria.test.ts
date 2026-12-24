import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { expect, it } from "vitest";
import evidence from "../../plugins/curadoria-material-flip-animation-uploader-20261222.json";
import registry from "../../plugins/catalog.json";
import { getStudioPluginCards, parseStudioPluginRegistry } from "./studio-plugin-catalog";
import { inspectRbxmx } from "./capabilities/rbxmx-inspection";
import { checkPublicationFormat, publicationStaticAudit } from "./capabilities/publication-format";

const sha = (data: Buffer) => createHash("sha256").update(data).digest("hex");

function unzip(data: Buffer) {
  let at = 0;
  const files = new Map<string, Buffer>();
  while (at + 30 < data.length && data.readUInt32LE(at) === 0x04034b50) {
    const nameLength = data.readUInt16LE(at + 26);
    const extraLength = data.readUInt16LE(at + 28);
    const compressed = data.readUInt32LE(at + 18);
    const name = data.subarray(at + 30, at + 30 + nameLength).toString("utf8");
    const start = at + 30 + nameLength + extraLength;
    expect(name).toMatch(/^[A-Za-z0-9_.-]+$/);
    expect(files.has(name)).toBe(false);
    expect(data.readUInt16LE(at + 6)).toBe(0);
    expect(data.readUInt16LE(at + 8)).toBe(8);
    const unzipped = inflateRawSync(data.subarray(start, start + compressed), { maxOutputLength: 128_000 });
    expect(unzipped.length).toBe(data.readUInt32LE(at + 22));
    files.set(name, unzipped);
    at = start + compressed;
  }
  expect(data.readUInt32LE(at)).toBe(0x02014b50);
  return files;
}

it("mantém dois produtos distintos, com revisão declarada e origem fixa", () => {
  const products = parseStudioPluginRegistry(registry);
  expect(evidence.map(({ slug }) => slug)).toEqual(["stravant-material-flip", "mass-animation-uploader"]);
  const cards = getStudioPluginCards();
  for (const e of evidence) {
    const row = products.find(({ slug }) => slug === e.slug);
    if (!row) throw Error("Registro ausente");
    expect(row.sourceUrl).toContain(row.revision);
    expect(row.review).toBe("static-only");
    expect(row.artifact.sha256).toBe(e.originalXmlSha256);
    expect(cards.find(({ slug }) => slug === e.slug)?.downloadUrl).toBe("/downloads/studio-plugins/" + e.slug + "-" + row.version + ".zip");
    expect(e.studio).toBe("not-tested");
    expect(e.antivirus).toBe("not-run");
  }
});

for (const e of evidence) {
  it("serve XML original sob a licença da fonte: " + e.slug, async () => {
    const row = parseStudioPluginRegistry(registry).find(({ slug }) => slug === e.slug);
    if (!row) throw Error("Registro ausente");
    const archive = await readFile("public/downloads/studio-plugins/" + row.slug + "-" + row.version + ".zip");
    expect(sha(archive)).toBe(row.package.sha256);
    expect(archive.length).toBe(row.package.bytes);
    const files = unzip(archive);
    expect([...files.keys()].sort()).toEqual([row.artifact.file, "LICENSE.txt", "ORIGEM.txt", ...e.thirdPartyLicenses.map(({ name }) => name)].sort());
    const model = files.get(row.artifact.file);
    const lic = files.get("LICENSE.txt");
    if (!model || !lic) throw Error("Pacote incompleto");
    expect(sha(lic)).toBe(row.package.licenseSha256);
    expect(sha(model)).toBe(row.artifact.sha256);
    expect(model.length).toBe(row.artifact.bytes);
    if (e.releaseDigest) expect("sha256:" + sha(model)).toBe(e.releaseDigest);
    for (const extra of e.thirdPartyLicenses) {
      const notice = files.get(extra.name);
      if (!notice) throw Error("Aviso de dependência ausente");
      expect(sha(notice)).toBe(extra.sha256);
      expect(notice.length).toBe(extra.bytes);
    }
    const xml = model.toString("utf8");
    const lines = inspectRbxmx(xml).map(({ text }) => text);
    expect(lines.length).toBeGreaterThan(100);
    const input = [...files].map(([path, content]) => ({ path, content: content.toString("utf8") }));
    expect(checkPublicationFormat("plugin", input)).toEqual({ ok: true, format: "Roblox RBXMX" });
    const scan = publicationStaticAudit("plugin", input);
    expect(scan.findings.map(({ code }) => code)).toEqual([]);
    expect(scan.status).toBe("no-static-indicators");
    if (e.slug === "stravant-material-flip") {
      expect(lines.some(line => line.includes("part:BreakJoints()"))).toBe(true);
      expect(row.notes.join(" ")).toContain("desconectar juntas");
    } else {
      const callbacks: string[] = [];
      inspectRbxmx(xml, (source) => callbacks.push(source));
      expect(callbacks).toHaveLength(1);
      expect(callbacks[0]?.match(/task\.spawn\(runUpload, targets, groupId\)/g)).toHaveLength(1);
      expect(callbacks[0]).toMatch(/confirmYesBtn\.MouseButton1Click:Connect\(function\(\)[\s\S]+task\.spawn\(runUpload, targets, groupId\)/);
      expect(callbacks[0]).toContain("Upload %d animation(s) to %s?");
      expect(row.notes.join(" ")).toContain("cria assets reais");
    }
  });
}
