import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-bigsoundbank-limiares-ambiencia-20261222.json";
import { assetDownload } from "./server/catalog-domain-api";
import { getAssetEntry } from "./resource-catalog";

const h = (b: Buffer) => createHash("sha256").update(b).digest("hex");

for (const row of batch.items) {
  it("confere download e evidência da paisagem sonora: " + row.slug, async () => {
    expect(await getAssetEntry(row.slug)).toMatchObject({ origin: "external", license: "CC0-1.0", categories: ["sfx"] });
    expect(row.studioTested).toBe(false);
    expect(row.peak).toBeLessThan(0.99);
    expect(row.seamMeanAbs).toBeLessThan(0.07);
    expect(Math.abs(row.lossyDecodedSamples - row.sampleRate * row.duration)).toBeLessThanOrEqual(512);
    const res = await assetDownload(new NextRequest("https://roforge.local/api/v3.5/assets/" + row.slug + "/download"), row.slug);
    expect(res.status).toBe(200);
    const zip = Buffer.from(await res.arrayBuffer());
    expect(h(zip)).toBe(row.zipSha256);
    const members = new Map<string, Buffer>();
    for (let i = 0; i + 30 <= zip.length && zip.readUInt32LE(i) === 0x04034b50;) {
      expect(zip.readUInt16LE(i + 8)).toBe(8);
      const len = zip.readUInt16LE(i + 26);
      const name = zip.toString("utf8", i + 30, i + 30 + len);
      const start = i + 30 + len + zip.readUInt16LE(i + 28);
      const end = start + zip.readUInt32LE(i + 18);
      expect(end).toBeLessThanOrEqual(zip.length);
      expect(members.has(name)).toBe(false);
      members.set(name, inflateRawSync(zip.subarray(start, end), { maxOutputLength: 3_000_000 }));
      i = end;
    }
    expect([...members.keys()].sort()).toEqual(Object.keys(row.memberHashes).sort());
    for (const [name, sha] of Object.entries(row.memberHashes)) expect(h(members.get(name)!)).toBe(sha);
    expect(members.get(row.slug + ".ogg")?.subarray(0, 4).toString()).toBe("OggS");
    expect(members.get("LEIA-ME.md")?.toString()).toContain(row.sourceUrl);
  });
}

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("separa as três gravações e mantém seus usos no índice do Doom", async () => {
  expect(new Set(batch.items.map(i => i.sourceSha256)).size).toBe(3);
  expect(new Set(batch.items.map(i => i.sourceUrl)).size).toBe(3);
  const path = "24 Catalogo/BigSoundBank - Três limiares sonoros.md";
  const body = await readFile("vaults/doom/content/" + path);
  const ix = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as { path: string; size: number; kind: string }[];
  expect(ix.filter(i => i.path === path)).toEqual([{ path, size: body.length, kind: "text" }]);
  for (const row of batch.items) expect(body.toString()).toContain(row.sourceUrl);
});
