import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { expect, it } from "vitest";
import evidence from "../../plugins/curadoria-pathforge-20261222.json";
import registry from "../../plugins/catalog.json";
import { getStudioPluginCards, parseStudioPluginRegistry } from "./studio-plugin-catalog";
import { inspectRbxmx } from "./capabilities/rbxmx-inspection";
import { checkPublicationFormat, publicationStaticAudit } from "./capabilities/publication-format";

const sha = (v: string | Buffer) => createHash("sha256").update(v).digest("hex");

async function unpack() {
  const plugin = parseStudioPluginRegistry(registry).find(x => x.slug === evidence.slug);
  if (!plugin) throw new Error("Registro PathForge ausente");
  const card = getStudioPluginCards().find(x => x.slug === evidence.slug);
  expect(card?.downloadUrl).toBe("/downloads/studio-plugins/" + plugin.slug + "-" + plugin.version + ".zip");
  expect(card?.releaseUrl).toContain(evidence.revision);
  expect(card?.sourceUrl).toContain(evidence.revision);
  const zip = await readFile("public" + card!.downloadUrl);
  expect(sha(zip)).toBe(plugin.package.sha256);
  expect(zip.length).toBe(plugin.package.bytes);
  const files = new Map<string, Buffer>();
  let pos = 0;
  while (pos + 30 < zip.length && zip.readUInt32LE(pos) === 0x04034b50) {
    expect(zip.readUInt16LE(pos + 6)).toBe(0);
    expect(zip.readUInt16LE(pos + 8)).toBe(8);
    const nameLen = zip.readUInt16LE(pos + 26);
    const start = pos + 30 + nameLen + zip.readUInt16LE(pos + 28);
    const end = start + zip.readUInt32LE(pos + 18);
    expect(end).toBeLessThan(zip.length);
    const name = zip.subarray(pos + 30, pos + 30 + nameLen).toString();
    expect(name).toMatch(/^(PathForge\.rbxmx|LICENSE\.txt|ORIGEM\.txt)$/);
    expect(files.has(name)).toBe(false);
    const data = inflateRawSync(zip.subarray(start, end), { maxOutputLength: 100_000 });
    expect(data.length).toBe(zip.readUInt32LE(pos + 22));
    files.set(name, data);
    pos = end;
  }
  expect(zip.readUInt32LE(pos)).toBe(0x02014b50);
  return { plugin, files };
}

it("confere o ZIP local, MIT e a fonte fixada do PathForge", async () => {
  const { plugin, files } = await unpack();
  expect(plugin.license).toBe("MIT");
  expect(plugin.review).toBe("static-only");
  expect(evidence.upstreamRelease).toBe(false);
  expect(evidence.studioTested).toBe(false);
  expect(files.size).toBe(3);
  for (const [n, hash] of Object.entries(evidence.packageMembers)) expect(sha(files.get(n)!)).toBe(hash);
  expect(sha(files.get("LICENSE.txt")!)).toBe(plugin.package.licenseSha256);
  expect(files.get("LICENSE.txt")!.toString()).toContain("Alexey Pentegov");
  expect(files.get("ORIGEM.txt")!.toString()).toContain("não é versão indicada pelo autor");
  expect(sha(files.get(plugin.artifact.file)!)).toBe(plugin.artifact.sha256);
  expect(files.get(plugin.artifact.file)!.length).toBe(plugin.artifact.bytes);
});

it("valida os 15 scripts sem executá-los e registra os efeitos determinísticos em cena", async () => {
  const { plugin, files } = await unpack();
  const xml = files.get(plugin.artifact.file)!.toString();
  const code: string[] = [];
  inspectRbxmx(xml, s => code.push(s));
  expect(code).toHaveLength(15);
  expect(code.map(s => sha(s.replace(/\r\n/g, "\n").replace(/\n+$/, ""))).sort()).toEqual(evidence.sourceHashes.map(s => s.sha256).sort());
  const all = code.join("\n");
  expect([...all.matchAll(/\brequire\((.*?)\)/g)]).toHaveLength(evidence.localRequireCount);
  expect(all).not.toMatch(/RequestAsync|PostAsync|GetAsync\(|HttpGet|HttpPost|loadstring|LoadAsset|GetObjects|CreateAssetAsync|FireServer|InvokeServer|\.Source\s*=/i);
  expect(all).toContain('local ROOT_NAME = "PathForge"');
  expect(all).toContain("old:Destroy()");
  expect(all).toContain("TryBeginRecording");
  expect(all).toContain("LiveRebuild.watch");
  expect(plugin.permissions.join(" ")).toContain("Live Rebuild é opcional");
  const source = [...files].map(([path, content]) => ({ path, content: content.toString() }));
  expect(checkPublicationFormat("plugin", source)).toEqual({ ok: true, format: "Roblox RBXMX" });
  expect(publicationStaticAudit("plugin", source).status).toBe("no-static-indicators");
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("registra a orientação de dependências e o tamanho correto da nota no Doom", async () => {
  const name = "24 Catalogo/Plugin Studio - PathForge.md";
  const note = await readFile("vaults/doom/content/" + name);
  const idx = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as { path: string; size: number; kind: string }[];
  expect(idx.filter(r => r.path === name)).toEqual([{ path: name, size: note.length, kind: "text" }]);
  expect(note.toString()).toContain("não passa pelo mesmo registro de Undo");
});
