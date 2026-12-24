import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-th-koeln-mocap-cotidiano-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
const sha = (x: Buffer) => createHash("sha256").update(x).digest("hex");

function unzip(z: Buffer) {
  const m = new Map<string, Buffer>();
  let off = 0;
  while (z.readUInt32LE(off) === 0x04034b50) {
    expect(z.readUInt16LE(off + 6)).toBe(0);
    expect(z.readUInt16LE(off + 8)).toBe(8);
    const comp = z.readUInt32LE(off + 18);
    const size = z.readUInt32LE(off + 22);
    const len = z.readUInt16LE(off + 26);
    const start = off + 30 + len + z.readUInt16LE(off + 28);
    const name = z.toString("ascii", off + 30, off + 30 + len);
    expect(m.has(name)).toBe(false);
    expect(name).toMatch(/^[a-zA-Z0-9_.-]+$/);
    const data = inflateRawSync(z.subarray(start, start + comp), { maxOutputLength: size });
    expect(data).toHaveLength(size);
    m.set(name, data);
    off = start + comp;
  }
  expect(z.readUInt32LE(off)).toBe(0x02014b50);
  return m;
}


it("conta um movimento distinto por família, não os formatos e os rigs de referência", () => {
  expect(batch.items).toHaveLength(7);
  expect(new Set(batch.items.map(item => item.motionSourceUrl)).size).toBe(7);
  expect(new Set(batch.items.map(item => item.sourceSha256)).size).toBe(7);
  expect(batch.candidateIndexRows).toBeGreaterThan(500);
  expect(batch.nearestMotionPairs.every(a => a.poseSignatureDistance > 1.7)).toBe(true);
});

for (const item of batch.items) {
  it("preserva créditos, movimento e a hierarquia de 21 ossos: " + item.slug, async () => {
    const entry = await getAssetEntry(item.slug);
    expect(entry).toMatchObject({ categories: ["animations"], author: item.author, sourceUrl: item.motionSourceUrl,
      license: "CC-BY-4.0", origin: "external", downloadUrl: item.download, previewUrl: item.preview });
    expect(item.validation.jointCount).toBe(21);
    expect(Object.keys(item.validation.hierarchy)).toHaveLength(21);
    expect(item.validation.hierarchy.Hips).toBe(null);
    expect(item.validation.maxRoundtripJointOffsetMeters).toBeLessThan(0.04);
    expect(item.validation.maxTemplateJointOffsetMeters).toBeLessThan(0.01);
    expect(item.validation.fbxFrameCount).toBeGreaterThan(50);
    expect(item.validation.captureFrameCount).toBeGreaterThan(item.validation.fbxFrameCount);
    const req = new NextRequest("https://roforge.local/api/v3.5/assets/" + item.slug + "/download");
    const response = await assetDownload(req, item.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const body = Buffer.from(await response.arrayBuffer());
    expect(body.length).toBe(item.zipBytes);
    expect(sha(body)).toBe(item.zipSha256);
    const files = unzip(body);
    expect([...files.keys()].sort()).toEqual(Object.keys(item.membersSha256).sort());
    for (const [name, hash] of Object.entries(item.membersSha256)) expect(sha(files.get(name)!)).toBe(hash);
    for (const [name, f] of Object.entries(item.files)) {
      const b = files.get(name)!;
      expect(b.length).toBe(f.bytes);
      expect(sha(b)).toBe(f.sha256);
      expect(b.toString("ascii",0,20)).toBe("Kaydara FBX Binary  ");
      expect(b.readUInt32LE(23)).toBe(7400);
    }
    const legal = files.get("CC-BY-4.0.txt")!;
    expect(sha(legal)).toBe(batch.rights.licenseTextHash);
    expect(legal.toString()).toContain("Attribution 4.0 International");
    const credit = files.get("ORIGEM.txt")!.toString();
    for (const ref of [item.capture,item.author,item.motionSourceUrl,item.rightsEvidence,item.licenseUrl]) expect(credit).toContain(ref);
    expect(files.get("LEIA-ME.md")!.toString()).toContain("Não é R6 nem R15");
    const preview = await readFile("public" + item.preview);
    expect(sha(preview)).toBe(item.previewSha256);
    expect(preview.toString("ascii",8,12)).toBe("WEBP");
  });
}
