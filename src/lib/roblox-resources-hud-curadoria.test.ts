import { createHash } from "node:crypto";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-roblox-resources-hud-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (b: Buffer) => createHash("sha256").update(b).digest("hex");

function unpack(data: Buffer) {
  const files = new Map<string, Buffer>();
  let i = 0;
  while (data.readUInt32LE(i) === 0x04034b50) {
    expect(data.readUInt16LE(i + 6) & 9).toBe(0);
    expect(data.readUInt16LE(i + 8)).toBe(8);
    const size = data.readUInt32LE(i + 18);
    const bytes = data.readUInt32LE(i + 22);
    const nameLen = data.readUInt16LE(i + 26);
    const body = i + 30 + nameLen + data.readUInt16LE(i + 28);
    expect(body + size).toBeLessThanOrEqual(data.length);
    const name = data.toString("utf8", i + 30, i + 30 + nameLen);
    const value = inflateRawSync(data.subarray(body, body + size), { maxOutputLength: 131072 });
    expect(files.has(name)).toBe(false);
    expect(value).toHaveLength(bytes);
    files.set(name, value);
    i = body + size;
  }
  expect(data.readUInt32LE(i)).toBe(0x02014b50);
  return files;
}
it("conta cinco famílias, e não instâncias ou componentes internos", () => {
  expect(batch).toHaveLength(5);
  expect(new Set(batch.map((r) => r.modelSha256)).size).toBe(5);
});
for (const row of batch) {
  it("serve modelo e licença: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["ui", "roblox"]);
    expect(entry?.license).toBe("MIT");
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.downloadUrl).toBe(row.file);
    const route = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const res = await assetDownload(new NextRequest(route), row.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    const data = Buffer.from(await res.arrayBuffer());
    expect(data).toHaveLength(row.bytes);
    expect(digest(data)).toBe(row.sha256);
    const files = unpack(data);
    expect([...files.keys()].sort()).toEqual([row.model, "LICENSE.txt", "LEIA-ME.txt"].sort());
    const model = files.get(row.model);
    const license = files.get("LICENSE.txt");
    if (!model || !license) throw Error("Modelo ou licença ausente");
    expect(digest(license)).toBe(row.licenseSha256);
    expect(model).toHaveLength(row.modelBytes);
    expect(digest(model)).toBe(row.modelSha256);
    if (row.model.endsWith(".rbxm")) {
      expect(model.subarray(0, 8).toString("ascii")).toBe("<roblox!");
      expect(model.readUInt32LE(20)).toBe(row.instanceCount);
      expect(digest(model)).toBe(row.sources[0].sha256);
    } else {
      const xml = model.toString("utf8");
      expect(xml.match(/<Item\s/g)).toHaveLength(row.instanceCount);
      expect(xml).not.toMatch(/Script|rbxassetid:|https?:\/\/|<ProtectedString|<BinaryString/i);
    }
  });
}
