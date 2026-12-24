import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-skyrally-circuitos-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha256 = (data: Buffer) => createHash("sha256").update(data).digest("hex");
const packed = /^[a-z0-9-]+\.rbxmx$|^(?:rota\.json|CREDITOS\.txt|LICENSE\.txt)$/;

function unzip(data: Buffer) {
  const files = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 4 <= data.length && data.readUInt32LE(offset) === 0x04034b50) {
    expect(offset + 30).toBeLessThanOrEqual(data.length);
    expect(data.readUInt16LE(offset + 6) & 9).toBe(0);
    expect(data.readUInt16LE(offset + 8)).toBe(8);
    const compressed = data.readUInt32LE(offset + 18);
    const raw = data.readUInt32LE(offset + 22);
    const nameLen = data.readUInt16LE(offset + 26);
    const content = offset + 30 + nameLen + data.readUInt16LE(offset + 28);
    expect(content + compressed).toBeLessThanOrEqual(data.length);
    const name = data.toString("utf8", offset + 30, offset + 30 + nameLen);
    expect(name).toMatch(packed);
    expect(files.has(name)).toBe(false);
    const value = inflateRawSync(data.subarray(content, content + compressed), { maxOutputLength: 2_000_000 });
    expect(value).toHaveLength(raw);
    files.set(name, value);
    offset = content + compressed;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return files;
}

it("conta quatro circuitos distintos e não cada desvio ou ponto", () => {
  expect(batch).toHaveLength(4);
  expect(new Set(batch.map((row) => row.sourceGitBlob)).size).toBe(4);
  expect(new Set(batch.map((row) => row.sha256)).size).toBe(4);
  expect(batch.map((row) => row.partCount).reduce((a, b) => a + b, 0)).toBe(1_673);
  expect(batch.map((row) => row.alternates).reduce((a, b) => a + b, 0)).toBe(6);
  expect(batch.filter((row) => row.mode === "aerial")).toHaveLength(2);
  expect(batch.filter((row) => row.mode === "terrestrial")).toHaveLength(2);
});

type Route = {
  source: string;
  sourceGitBlob: string;
  sourceSha256: string;
  waypoints: Array<{ pos: [number, number, number]; station: number }>;
  alternates: Array<{ enter: number; rejoin: number }>;
  checkpoints: Array<{ index: number }>;
  gaps: Array<[number, number]>;
};

for (const row of batch) {
  it("serve o blockout, o mapa de coordenadas e os créditos: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["maps"]);
    expect(entry?.license).toBe("MIT");
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.previewUrl).toBe(row.preview);
    expect(entry?.downloadUrl).toBe(row.file);

    const preview = await readFile("public" + row.preview);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(sha256(preview)).toBe(row.previewSha256);

    const api = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const response = await assetDownload(new NextRequest(api), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await response.arrayBuffer());
    expect(zip).toHaveLength(row.bytes);
    expect(sha256(zip)).toBe(row.sha256);
    const files = unzip(zip);
    expect([...files.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [name, hash] of Object.entries(row.membersSha256)) {
      const file = files.get(name);
      if (!file) throw new Error("Não foi encontrado: " + name);
      expect(sha256(file)).toBe(hash);
    }
    const license = files.get("LICENSE.txt")?.toString("utf8");
    expect(license).toContain("Copyright (c) 2026 Waku Worldwide");
    expect(license).toContain("Permission is hereby granted");
    expect(files.get("CREDITOS.txt")?.toString("utf8")).toContain(row.sourceUrl);

    const xml = files.get(row.slug + ".rbxmx")?.toString("utf8");
    if (!xml) throw new Error("RBXMX ausente");
    const classes = [...xml.matchAll(/<Item class="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(classes)).toEqual(new Set(["Model", "Folder", "Part"]));
    expect(classes.filter((cls) => cls === "Part")).toHaveLength(row.partCount);
    expect(xml.match(/<bool name="Anchored">true<\/bool>/g)).toHaveLength(row.partCount);
    expect(xml.match(/<string name="Name">Pórtico \d{2} /g)).toHaveLength(3 * row.checkpoints);
    expect(xml).not.toMatch(/Script|rbxasset|https?:\/\/|RemoteEvent|MeshId|TextureId|<ProtectedString|<BinaryString/i);
    const collision = /<bool name="CanCollide">true<\/bool>/;
    expect(collision.test(xml)).toBe(row.mode === "terrestrial");

    const route = JSON.parse(files.get("rota.json")?.toString("utf8") ?? "null") as Route;
    expect(route.source).toBe(row.sourceUrl);
    expect(route.sourceGitBlob).toBe(row.sourceGitBlob);
    expect(route.sourceSha256).toBe(row.sourceSha256);
    expect(route.waypoints).toHaveLength(row.points);
    expect(route.waypoints[0]).toMatchObject({ pos: [0, 0, 0], station: 0 });
    expect(route.waypoints.at(-1)).toMatchObject({ pos: [0, 0, 0], station: row.length });
    expect(route.waypoints.every((point, i, all) => i === 0 || point.station > all[i - 1].station)).toBe(true);
    expect(route.checkpoints.map((point) => point.index)).toEqual(Array.from({ length: row.checkpoints }, (_, i) => i + 1));
    expect(route.alternates).toHaveLength(row.alternates);
    expect(route.alternates.every((alt) => alt.enter > 0 && alt.rejoin > alt.enter && alt.rejoin < row.length)).toBe(true);
    expect(route.gaps).toHaveLength(row.gaps);
    if (row.key === "space4") expect(route.gaps).toEqual([[4187.7, 4210.3]]);
    if (row.key === "snow1") {
      const low = route.waypoints.find((point) => point.station > 230 && point.station < 231);
      const high = route.waypoints.find((point) => point.station > 3084 && point.station < 3085);
      if (!low || !high) throw new Error("Travessia em desnível ausente");
      expect(Math.hypot(low.pos[0] - high.pos[0], low.pos[2] - high.pos[2])).toBeLessThan(6);
      expect(high.pos[1] - low.pos[1]).toBeGreaterThan(97);
    }
  });
}
