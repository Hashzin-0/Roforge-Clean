import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { it, expect } from "vitest";
import inventory from "../../assets/curadoria-morph-aparencia-reversivel-20261222.json";
const batch = inventory.items;
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (data: Buffer) => createHash("sha256").update(data).digest("hex");

function unpack(zip: Buffer) {
  const files = new Map<string, Buffer>();
  let p = 0;
  while (zip.readUInt32LE(p) === 0x04034b50) {
    expect(zip.readUInt16LE(p + 6) & 9).toBe(0);
    expect(zip.readUInt16LE(p + 8)).toBe(8);
    const n = zip.readUInt16LE(p + 26), len = zip.readUInt32LE(p + 18);
    const name = zip.toString("ascii", p + 30, p + 30 + n);
    expect(name).toMatch(/^(?:morph-local\.rbxmx|CREDITOS\.txt|LEIA-ME\.md|LICENSE\.txt|manifesto\.json)$/);
    expect(files.has(name)).toBe(false);
    const start = p + 30 + n + zip.readUInt16LE(p + 28);
    expect(start + len).toBeLessThan(zip.length);
    const data = inflateRawSync(zip.subarray(start, start + len), { maxOutputLength: 3_250_000 });
    expect(data.length).toBe(zip.readUInt32LE(p + 22));
    files.set(name, data);
    p = start + len;
  }
  expect(zip.readUInt32LE(p)).toBe(0x02014b50);
  return files;
}



it("conta uma família Roblox com dois perfis, sem contá-los separadamente", async () => {
  expect(batch).toHaveLength(1);
  const [r] = batch;
  const item = await getAssetEntry(r.slug);
  expect(item?.title).toBe(r.source.title);
  expect(item?.categories).toEqual(["roblox"]);
  expect(item?.origin).toBe("own");
  expect(item?.author).toBe(r.author);
  expect(item?.downloadUrl).toBe(r.file);
  expect(item?.license).toBe("MIT");
  expect(item?.previewUrl).toBe(r.preview);
  const preview = await readFile("public" + r.preview);
  expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
  expect(sha(preview)).toBe(r.previewSha256);
  expect(r.source.profileNames).toEqual(["Aurora","Caldeira"]);
});

it("entrega RBXMX e um módulo inerte, sem runtime Roblox atestado", async () => {
  const [r] = batch;
  const resp = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + r.slug + "/download"), r.slug);
  expect(resp.status).toBe(200);
  expect(resp.headers.get("content-type")).toBe("application/zip");
  const zip = Buffer.from(await resp.arrayBuffer());
  expect(zip.length).toBe(r.bytes);
  expect(sha(zip)).toBe(r.sha256);
  const members = unpack(zip);
  expect([...members.keys()].sort()).toEqual(Object.keys(r.members).sort());
  for (const [name, hash] of Object.entries(r.members)) expect(sha(members.get(name)!)).toBe(hash);
  expect(JSON.parse(members.get("manifesto.json")!.toString("utf8"))).toEqual(r.source);
  expect(members.get("LEIA-ME.md")!.toString()).toContain("Não foi feito teste no Studio");
  expect(members.get("LICENSE.txt")!.toString()).toMatch(/^MIT License/);
  expect(r.source.mockCases).toHaveLength(7);
  expect(r.source.studioTested).toBe(false);
  expect(r.source.autoRun).toBe(false);
  expect(r.source.externalAssetIds).toBe(false);
  const body = members.get("morph-local.rbxmx")!.toString("utf8");
  expect(body).toContain('<roblox version="4">');
  expect(body).not.toMatch(/rbxassetid:\/\/|https?:|class="(?:LocalScript|Script|RemoteEvent|RemoteFunction)"|HttpService|loadstring/i);
  for (const [kind, n] of Object.entries(r.source.classes)) {
    expect(body.match(new RegExp('<Item class="' + kind + '"', "g"))).toHaveLength(n);
  }
  const xmlSource = /<string name="Source"><!\[CDATA\[([\s\S]*?)\]\]><\/string>/.exec(body);
  expect(xmlSource).not.toBeNull();
  expect(sha(Buffer.from(xmlSource![1]))).toBe(r.source.moduleSourceSha256);
  expect(xmlSource![1]).toContain("ApplyDescriptionAsync");
});
