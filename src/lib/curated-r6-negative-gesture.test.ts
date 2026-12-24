import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import evidence from "../../assets/curadoria-roforge-r6-negativa-silenciosa-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (b: Buffer) => createHash("sha256").update(b).digest("hex");

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("serve exatamente um exercício autoral R6, com 7 quadros editáveis e somente dados", async () => {
  expect(evidence.externalClips).toBe(0);
  expect(evidence.originalExercises).toBe(1);
  expect(evidence.aiAssisted).toBe(true);
  const row = evidence.entries[0]!;
  expect(await getAssetEntry(row.slug)).toMatchObject({ origin: "own", categories: ["r6", "animations"], license: "CC0-1.0" });
  const res = await assetDownload(new NextRequest("https://roforge.local/api/v3.5/assets/" + row.slug + "/download"), row.slug);
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toBe("application/zip");
  const zip = Buffer.from(await res.arrayBuffer());
  expect(digest(zip)).toBe(evidence.zipSha256);
  const files = new Map<string, Buffer>();
  for (let off = 0; off + 30 <= zip.length && zip.readUInt32LE(off) === 0x04034b50;) {
    expect(zip.readUInt16LE(off + 8)).toBe(8);
    const n = zip.readUInt16LE(off + 26), x = zip.readUInt16LE(off + 28);
    const name = zip.toString("ascii", off + 30, off + 30 + n);
    const start = off + 30 + n + x, end = start + zip.readUInt32LE(off + 18);
    expect(end).toBeLessThanOrEqual(zip.length);
    expect(files.has(name)).toBe(false);
    files.set(name, inflateRawSync(zip.subarray(start, end), { maxOutputLength: 50000 }));
    off = end;
  }
  expect([...files.keys()].sort()).toEqual(["LEIA-ME.md", "LICENSE.txt", "Negativa-silenciosa-R6.rbxmx"]);
  expect(digest(files.get("LICENSE.txt")!)).toBe(evidence.licenseSha256);
  const model = files.get("Negativa-silenciosa-R6.rbxmx")!;
  expect(digest(model)).toBe(evidence.contents[0]!.sha256);
  const text = model.toString("utf8");
  const cls = [...text.matchAll(/<Item class="([^"]+)"/g)].map(m => m[1]);
  expect(new Set(cls)).toEqual(new Set(["KeyframeSequence", "Keyframe", "Pose"]));
  expect(cls.filter(c => c === "Keyframe")).toHaveLength(7);
  expect(cls.filter(c => c === "Pose")).toHaveLength(49);
  expect(text).not.toMatch(/<!DOCTYPE|<!ENTITY|rbxassetid:|UpperTorso|LowerTorso|LowerArm|UpperArm/i);
  expect(text).toContain('<bool name="Loop">false</bool>');
  expect([...text.matchAll(/<float name="Time">([^<]+)<\/float>/g)].map(m => Number(m[1]))).toEqual(evidence.timing);
  const note = "24 Catalogo/Roforge - Exercício R6 de negativa silenciosa.md";
  const body = await readFile("vaults/doom/content/" + note);
  const index = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as { path: string; size: number; kind: string }[];
  expect(index.filter(i => i.path === note)).toEqual([{ path: note, size: body.length, kind: "text" }]);
  expect(body.toString()).toContain(row.slug);
});
