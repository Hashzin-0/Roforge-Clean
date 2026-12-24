import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-vinish-r15-civil-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const hash = (d: Buffer) => createHash("sha256").update(d).digest("hex");

function unzip(buf: Buffer) {
  let cursor = 0;
  const zip = new Map<string, Buffer>();
  while (buf.readUInt32LE(cursor) === 0x04034b50) {
    expect(buf.readUInt16LE(cursor + 6)).toBe(0);
    expect(buf.readUInt16LE(cursor + 8)).toBe(8);
    const compressed = buf.readUInt32LE(cursor + 18);
    const bytes = buf.readUInt32LE(cursor + 22);
    const nameLen = buf.readUInt16LE(cursor + 26);
    const start = cursor + 30 + nameLen + buf.readUInt16LE(cursor + 28);
    const name = buf.subarray(cursor + 30, cursor + 30 + nameLen).toString("ascii");
    expect(name).toMatch(/^[a-zA-Z0-9_.-]+$/);
    expect(zip.has(name)).toBe(false);
    const entry = inflateRawSync(buf.subarray(start, start + compressed), { maxOutputLength: bytes });
    expect(entry).toHaveLength(bytes);
    zip.set(name, entry);
    cursor = start + compressed;
  }
  expect(buf.readUInt32LE(cursor)).toBe(0x02014b50);
  return zip;
}

it("mantém quatro clipes civis distintos e escopo R15 no catálogo", async () => {
  expect(batch.items).toHaveLength(4);
  expect(new Set(batch.items.map((r) => r.sourceSampleDigest)).size).toBe(4);
  expect(batch.items.reduce((n, r) => n + r.frames, 0)).toBe(346);
  expect(batch.items.filter((x) => x.loop)).toHaveLength(2);
  for (const row of batch.items) {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["animations"]);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.license).toBe("CC-BY-4.0");
    expect(entry?.previewUrl).toBe(row.preview);
  }
});

for (const row of batch.items) {
  it("baixa o KeyframeSequence sem modelos, scripts ou AssetId: " + row.slug, async () => {
    const req = new NextRequest("https://roforge.local/api/v3.5/assets/" + row.slug + "/download");
    const response = await assetDownload(req, row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const archive = Buffer.from(await response.arrayBuffer());
    expect(hash(archive)).toBe(row.archiveSHA256);
    const zip = unzip(archive);
    expect([...zip.keys()].sort()).toEqual(["COMO-USAR.txt", "CREDITOS.txt", "RETARGET.json", row.file]);
    expect(hash(zip.get("RETARGET.json")!)).toBe(row.retargetSHA256);
    expect(zip.get("CREDITOS.txt")!.toString("utf8")).toContain(batch.source.declaredLicense);
    expect(zip.get("CREDITOS.txt")!.toString("utf8")).toContain(row.sourceUrl);
    const raw = zip.get(row.file)!;
    expect(raw).toHaveLength(row.rbxmxBytes);
    expect(hash(raw)).toBe(row.rbxmxSHA256);
    const xml = raw.toString("utf8");
    expect(xml).toContain('<roblox version="4">');
    const allClasses = Array.from(xml.matchAll(/<Item class="([^"]+)"/g), (m) => m[1]);
    expect(new Set(allClasses)).toEqual(new Set(["KeyframeSequence", "Keyframe", "Pose"]));
    expect(allClasses.filter((c) => c === "KeyframeSequence")).toHaveLength(1);
    expect(allClasses.filter((c) => c === "Pose")).toHaveLength(row.frames * row.poseCountPerFrame);
    expect(xml).toContain('<bool name="Loop">' + String(row.loop) + "</bool>");
    expect(xml).not.toContain("rbxassetid");
    const times = Array.from(xml.matchAll(/<float name="Time">([^<]+)</g), (m) => Number(m[1]));
    expect(times).toHaveLength(row.frames);
    expect(times[0]).toBe(0);
    expect(times.at(-1)).toBeCloseTo(row.duration, 5);
    expect(times.every((t, i) => i === 0 || t > times[i - 1]!)).toBe(true);
    expect(row.distinctDrivenJoints).toBeGreaterThanOrEqual(4);
    expect(row.verifiedMaximumScalarDifference).toBeLessThan(1e-9);
    const p = await readFile("public" + row.preview);
    expect(hash(p)).toBe(row.previewSHA256);
    expect(p.toString("ascii", 8, 12)).toBe("WEBP");
    expect(p.includes("ANIM")).toBe(true);
  });
}
