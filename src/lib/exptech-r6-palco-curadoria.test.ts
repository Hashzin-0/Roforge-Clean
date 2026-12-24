import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-exptech-r6-palco-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (x: Buffer) => createHash("sha256").update(x).digest("hex");

function unzip(buf: Buffer) {
  const files = new Map<string, Buffer>();
  let off = 0;
  while (buf.readUInt32LE(off) === 0x04034b50) {
    const compressed = buf.readUInt32LE(off + 18);
    const bytes = buf.readUInt32LE(off + 22);
    const n = buf.readUInt16LE(off + 26);
    const start = off + 30 + n + buf.readUInt16LE(off + 28);
    const name = buf.toString("ascii", off + 30, off + 30 + n);
    expect(name).toMatch(/^[a-zA-Z0-9_.-]+$/);
    expect(buf.readUInt16LE(off + 6)).toBe(0);
    expect(buf.readUInt16LE(off + 8)).toBe(8);
    expect(files.has(name)).toBe(false);
    const v = inflateRawSync(buf.subarray(start, start + compressed), { maxOutputLength: bytes });
    expect(v).toHaveLength(bytes);
    files.set(name, v);
    off = start + compressed;
  }
  expect(buf.readUInt32LE(off)).toBe(0x02014b50);
  return files;
}

it("conta famílias e documenta fontes civis e distintas em R6", async () => {
  expect(batch.items).toHaveLength(3);
  expect(batch.items.reduce((n, r) => n + r.frames, 0)).toBe(856);
  expect(batch.checks.historicalAnimationMetadataReviewed).toBeGreaterThan(200);
  expect(new Set(batch.items.map((r) => r.sourceBvhSHA256)).size).toBe(3);
  expect(batch.checks.nearestNewMotionPairs.every((p) => p.meanJointDegrees > 12)).toBe(true);
  for (const r of batch.items) {
    const entry = await getAssetEntry(r.slug);
    expect(entry?.categories).toEqual(["animations", "r6"]);
    expect(entry?.license).toBe("CC-BY-4.0");
    expect(entry?.sourceUrl).toBe(r.sourceUrl);
    expect(r.sourceUrl).toContain("/tree/" + batch.source.commit + "/");
    expect(entry?.previewUrl).toBe(r.preview);
    expect(entry?.downloadUrl).toBe(r.download);
  }
});

for (const r of batch.items) {
  it("serve RBXMX sem scripts e com origem pinada: " + r.slug, async () => {
    expect(r.poseCount).toBe(7);
    expect(r.scalarError).toBeLessThan(1e-9);
    expect(r.stepDegreesMax).toBeLessThan(22);
    const req = new NextRequest("https://roforge.local/api/v3.5/assets/" + r.slug + "/download");
    const result = await assetDownload(req, r.slug);
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("application/zip");
    const raw = Buffer.from(await result.arrayBuffer());
    expect(sha(raw)).toBe(r.archiveSHA256);
    expect(raw).toHaveLength(r.bytes);
    const files = unzip(raw);
    expect([...files.keys()].sort()).toEqual(["COMO-USAR.txt", "CREDITOS.txt", "RETARGET.json", r.rbxmx]);
    expect(sha(files.get(r.rbxmx)!)).toBe(r.rbxmxSHA256);
    expect(sha(files.get("RETARGET.json")!)).toBe(r.motionMetadataSHA256);
    expect(files.get("CREDITOS.txt")!.toString("utf8")).toContain(batch.source.licenseUrl);
    const text = files.get(r.rbxmx)!.toString("utf8");
    const cls = [...text.matchAll(/<Item class="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(cls)).toEqual(new Set(["KeyframeSequence", "Keyframe", "Pose"]));
    expect(cls.filter((n) => n === "KeyframeSequence")).toHaveLength(1);
    expect(cls.filter((n) => n === "Pose")).toHaveLength(r.frames * 7);
    for (const name of ["HumanoidRootPart", "Torso", "Head", "Left Arm", "Right Arm", "Left Leg", "Right Leg"]) {
      expect(text.match(new RegExp('<string name="Name">' + name + '</string>', "g"))).toHaveLength(r.frames);
    }
    expect(text).not.toMatch(/rbxassetid|AnimationId|<(?:Script|Callback)|ParticleEmitter|http/i);
    const times = [...text.matchAll(/<float name="Time">([^<]+)/g)].map((m) => Number(m[1]));
    expect(times).toHaveLength(r.frames);
    expect(times[0]).toBe(0);
    expect(times.at(-1)).toBeCloseTo(r.duration, 5);
    expect(times.every((x, i) => i === 0 || x > times[i - 1]!)).toBe(true);
    const preview = await readFile("public" + r.preview);
    expect(sha(preview)).toBe(r.previewSHA256);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(preview.includes("ANIM")).toBe(true);
  });
}
