import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import evidence from "../../assets/curadoria-roforge-r6-aplauso-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (b: Buffer) => createHash("sha256").update(b).digest("hex");

function entries(zip: Buffer): Map<string, Buffer> {
  const files = new Map<string, Buffer>();
  for (let off = 0; off + 30 <= zip.length && zip.readUInt32LE(off) === 0x04034b50;) {
    expect(zip.readUInt16LE(off + 8)).toBe(8);
    const n = zip.readUInt16LE(off + 26), x = zip.readUInt16LE(off + 28);
    const name = zip.toString("ascii", off + 30, off + 30 + n);
    const start = off + 30 + n + x, end = start + zip.readUInt32LE(off + 18);
    expect(end).toBeLessThanOrEqual(zip.length);
    expect(files.has(name)).toBe(false);
    files.set(name, inflateRawSync(zip.subarray(start, end), { maxOutputLength: 70000 }));
    off = end;
  }
  return files;
}

it("downloads one original R6 animation with two markers, no executable content and preserved license", async () => {
  expect(evidence.externalImports).toBe(0);
  expect(evidence.pluginImports).toBe(0);
  const row = evidence.asset;
  expect(await getAssetEntry(row.slug)).toMatchObject({
    origin: "own", categories: ["r6", "animations"], license: "CC0-1.0", previewKind: "image",
  });
  const req = new NextRequest("https://roforge.local/api/v3.5/assets/" + row.slug + "/download");
  const response = await assetDownload(req, row.slug);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/zip");
  const zip = Buffer.from(await response.arrayBuffer());
  expect(digest(zip)).toBe(evidence.zipSha256);
  const files = entries(zip);
  const modelName = "Aplauso-em-dois-toques-R6.rbxmx";
  expect([...files.keys()].sort()).toEqual([modelName, "LEIA-ME.md", "LICENSE.txt"]);
  const lic = files.get("LICENSE.txt")!;
  expect(digest(lic)).toBe(evidence.licenseSha256);
  const model = files.get(modelName)!;
  expect(digest(model)).toBe(evidence.xmlSha256);
  const data = model.toString("utf8");
  expect(data).not.toMatch(/<!DOCTYPE|<!ENTITY|rbxassetid:|UpperTorso|LowerTorso|LowerArm/i);
  expect(data).toContain('<bool name="Loop">false</bool>');
  expect(data).toContain('<token name="Priority">2</token>');
  const cls = Array.from(data.matchAll(/<Item class="([^"]+)"/g), m => m[1]);
  expect(new Set(cls)).toEqual(new Set(["KeyframeSequence", "Keyframe", "Pose", "KeyframeMarker"]));
  expect(cls.filter(c => c === "Pose")).toHaveLength(84);
  const blocks = data.split(/<Item class="Keyframe" /).slice(1);
  expect(blocks).toHaveLength(12);
  const times = blocks.map(b => Number(b.match(/<float name="Time">([^<]+)/)?.[1]));
  expect(times).toEqual(evidence.timesSeconds);
  expect(blocks.flatMap((b, i) => b.includes('class="KeyframeMarker"') ? [
    [times[i], b.match(/<string name="Value">([^<]+)/)?.[1]] ] : []))
    .toEqual([[0.58, "1"], [0.99, "2"]]);
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("indexes the Doom guidance, serves the documented static preview and records the uncompensated plugin gap", async () => {
  const note = "24 Catalogo/Aplauso em dois toques no R6.md";
  const body = await readFile("vaults/doom/content/" + note);
  const index = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as { path: string; size: number; kind: string }[];
  expect(index.filter(i => i.path === note)).toEqual([{ path: note, size: body.length, kind: "text" }]);
  expect(body.toString()).toContain(evidence.asset.slug);
  expect(body.toString()).toContain("Nenhum plugin é contabilizado");
  const preview = await readFile("public" + evidence.asset.previewUrl);
  expect(preview.toString("ascii", 0, 4)).toBe("RIFF");
  expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
  expect(digest(preview)).toBe(evidence.previewSha256);
  const deploy = await readFile("next.config.ts", "utf8");
  expect(deploy).toContain("./public" + evidence.asset.downloadUrl);
  expect(deploy).toContain("./public" + evidence.asset.previewUrl);
  expect(evidence.noStudioPlayback).toBe(true);
  expect(evidence.minimumModeledLateralGapStud).toBeCloseTo(.036, 6);
});
