import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import record from "../../assets/curadoria-roforge-bancada-juntas-20261222.json";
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

it("serve a bancada didática nativa e a prévia sem alterar os arquivos", async () => {
  const entry = await getAssetEntry(record.slug);
  expect(entry?.categories).toEqual(["3d"]);
  expect(entry?.license).toBe("MIT");
  expect(entry?.origin).toBe("own");
  expect(entry?.description).toContain("Exercício");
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

it("preserva apenas duas juntas mecânicas passivas com vínculos internos", async () => {
  const model = unpack(await readFile("public" + record.file)).get("BancadaLimitesJuntas.rbxmx")!.toString();
  const classes = [...model.matchAll(/<Item class="([^"]+)" referent="([^"]+)"/g)];
  expect(classes).toHaveLength(18);
  const valid = new Set(["Model", "Part", "Attachment", "HingeConstraint", "BallSocketConstraint"]);
  expect(classes.every(([, name]) => valid.has(name))).toBe(true);
  const ids = new Set(classes.filter(([, name]) => name === "Attachment").map(row => row[2]));
  expect(ids.size).toBe(4);
  const references = [...model.matchAll(/<Ref name="Attachment[01]">([^<]+)<\/Ref>/g)].map(m => m[1]);
  expect(new Set(references)).toEqual(ids);
  expect(model.match(/<bool name="Anchored">false<\/bool>/g)).toHaveLength(2);
  expect(model).toContain('<float name="LowerAngle">-35</float>');
  expect(model).toContain('<float name="UpperAngle">50</float>');
  expect(model).toContain('<float name="UpperAngle">30</float>');
  expect(model).toContain('<float name="TwistLowerAngle">-20</float>');
  expect(model).toContain('<float name="TwistUpperAngle">20</float>');
  expect(model).not.toMatch(/ProtectedString|rbxassetid|<!DOCTYPE/);
  expect(record.studioTested).toBe(false);
  expect(record.luneRoundTripIdentical).toBe(true);
});
