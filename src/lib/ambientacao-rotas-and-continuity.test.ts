import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../skills/external/curadoria-ambientacao-rotas-camadas-20261222.json";
import { getCatalogEntry, getCatalogFile } from "./catalog";
import { GET as archive } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

function zipContents(buf: Buffer) {
  const result = new Map<string, Buffer>();
  for (let at = 0; at + 30 <= buf.length && buf.readUInt32LE(at) === 0x04034b50;) {
    const method = buf.readUInt16LE(at + 8);
    const nameLength = buf.readUInt16LE(at + 26);
    const start = at + 30 + nameLength + buf.readUInt16LE(at + 28);
    const end = start + buf.readUInt32LE(at + 18);
    expect(end).toBeLessThanOrEqual(buf.length);
    const name = buf.toString("utf8", at + 30, at + 30 + nameLength);
    expect(result.has(name)).toBe(false);
    if (method !== 0 && method !== 8) throw Error("Formato ZIP inesperado");
    result.set(name, method === 8 ? inflateRawSync(buf.subarray(start, end)) : buf.subarray(start, end));
    at = end;
  }
  return result;
}

for (const row of batch.catalogProfiles) {
  it("valida licença, download e referências: " + row.slug, async () => {
    const kind = row.kind === "skill" ? "skill" : "agent";
    const main = kind === "skill" ? "SKILL.md" : "AGENT.md";
    const record = await getCatalogEntry(kind, row.slug);
    expect(record?.sourceUrl).toContain(row.sourceRevision);
    const registry = JSON.parse(await readFile("skills/external/roblox-production.json", "utf8")) as { slug: string; license: string }[];
    expect(registry.find(item => item.slug === row.slug)?.license).toBe(row.license);
    expect(record?.installCommands ?? []).toEqual([]);
    expect(row.dedup.compared).toBeGreaterThan(100);
    expect(row.dedup.nearest[0]?.[0]).toBeLessThan(0.04);
    const names = [main, "LICENSE.txt", "SOURCE.md"];
    expect(record?.files?.map(f => f.path).sort()).toEqual([...names].sort());
    const res = await archive(new NextRequest("https://example.test"), { params: Promise.resolve({ kind, slug: row.slug }) });
    expect(res.status).toBe(200);
    const files = zipContents(Buffer.from(await res.arrayBuffer()));
    expect(files.size).toBe(3);
    for (const name of names) {
      const result = await getCatalogFile(kind, row.slug, name);
      if (!result) throw Error("Arquivo indisponível: " + name);
      const bytes = Buffer.from(result.content);
      const digest = createHash("sha256").update(bytes).digest("hex");
      expect(digest).toBe((row.files as Record<string, string | undefined>)[name]);
      expect(files.get(row.slug + "/" + name)).toEqual(bytes);
      if (name === "SOURCE.md") expect(result.content).toContain(row.sourceUrl);
      if (name === "LICENSE.txt") expect(digest).toBe(row.licenseSha256);
      if (name === main) {
        expect(result.content).not.toMatch(/<script|```|^(tools|commands|hooks|permissions):/m);
        for (const mark of row.markers) expect(result.content).toContain(mark);
      }
    }
  });
}

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("mantém o resumo dos dois perfis no índice do Doom", async () => {
  const path = "24 Catalogo/Ambientação Roblox - Rotas na neblina e continuidade sonora.md";
  const body = await readFile("vaults/doom/content/" + path);
  const index = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as { path: string; size: number; kind: string }[];
  expect(index.filter(i => i.path === path)).toEqual([{ path, size: body.length, kind: "text" }]);
  for (const row of batch.catalogProfiles) expect(body.toString()).toContain("/catalogo/" + row.kind + "/" + row.slug);
  expect(batch.catalogProfiles.every(p => p.tags.includes("ambientação"))).toBe(true);
});
