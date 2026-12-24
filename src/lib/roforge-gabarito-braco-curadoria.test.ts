import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import record from "../../assets/curadoria-roforge-gabarito-braco-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");

function unpack(zip:Buffer){
  const files=new Map<string,Buffer>();let cursor=0;
  while(cursor+30<=zip.length && zip.readUInt32LE(cursor)===0x04034b50){
    expect(zip.readUInt16LE(cursor+6)&9).toBe(0);
    expect(zip.readUInt16LE(cursor+8)).toBe(8);
    const bytes=zip.readUInt32LE(cursor+18), len=zip.readUInt16LE(cursor+26);
    const start=cursor+30+len+zip.readUInt16LE(cursor+28);
    expect(start+bytes).toBeLessThan(zip.length);
    const name=zip.toString("utf8",cursor+30,cursor+30+len);
    expect(files.has(name)).toBe(false);
    files.set(name,inflateRawSync(zip.subarray(start,start+bytes),{maxOutputLength:40000}));
    cursor=start+bytes;
  }
  return files;
}

it("serve o gabarito didático nativo e a prévia sem alterar os arquivos", async () => {
  const entry = await getAssetEntry(record.slug);
  expect(entry?.categories).toEqual(["3d"]);
  expect(entry?.license).toBe("MIT");
  expect(entry?.origin).toBe("own");
  expect(entry?.description).toContain("Rigging didático");
  const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + record.slug + "/download"), record.slug);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/zip");
  const zip = Buffer.from(await response.arrayBuffer());
  expect(zip).toHaveLength(record.bytes);
  expect(sha(zip)).toBe(record.sha256);
  const files = unpack(zip);
  expect([...files.keys()].sort()).toEqual(Object.keys(record.membersSha256).sort());
  for (const [key, expected] of Object.entries(record.membersSha256)) expect(sha(files.get(key)!)).toBe(expected);
  expect(files.get("LICENCA-MIT.txt")?.toString()).toContain("MIT License");
  expect(sha(await readFile("public" + record.preview))).toBe(record.previewSha256);
});

it("preserva quatro motores e os dois alcances em um único gabarito inerte", async () => {
  const files = unpack(await readFile("public" + record.file));
  const model = files.get("GabaritoBracoR6R15.rbxmx")!.toString();
  const nodes = [...model.matchAll(/<Item class="([^"]+)" referent="([^"]+)"/g)];
  expect(nodes).toHaveLength(16);
  expect(new Set(nodes.map(n => n[1]))).toEqual(new Set(["Model", "Part", "Motor6D"]));
  expect(nodes.filter(n => n[1] === "Motor6D")).toHaveLength(4);
  const partIds = new Set(nodes.filter(n => n[1] === "Part").map(n => n[2]));
  const links = [...model.matchAll(/<Ref name="Part[01]">([^<]+)<\/Ref>/g)].map(n => n[1]);
  expect(links).toHaveLength(8);
  expect(links.every(id => partIds.has(id))).toBe(true);
  expect(model.match(/<CoordinateFrame name="C[01]">/g)).toHaveLength(8);
  expect(model.match(/<bool name="Anchored">false<\/bool>/g)).toHaveLength(4);
  expect(model).not.toMatch(/ProtectedString|rbxassetid|<!DOCTYPE/);
  expect(record.rig6).toEqual(["Torso", "Right Arm"]);
  expect(record.rig15).toEqual(["UpperTorso", "RightUpperArm", "RightLowerArm", "RightHand"]);
  expect(record.approxRelativeTipDifferenceStuds).toBeCloseTo(0.73831);
  expect(record.studioTested).toBe(false);
});
