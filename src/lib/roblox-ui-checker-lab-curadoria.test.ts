import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-roblox-ui-checker-lab-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const hash = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

function unpack(zip: Buffer) {
  const files = new Map<string, Buffer>();
  let pc = 0;
  while (pc + 30 <= zip.length && zip.readUInt32LE(pc) === 0x04034b50) {
    expect(zip.readUInt16LE(pc + 6) & 9).toBe(0);
    expect(zip.readUInt16LE(pc + 8)).toBe(8);
    const comp = zip.readUInt32LE(pc + 18);
    const size = zip.readUInt32LE(pc + 22);
    const label = zip.readUInt16LE(pc + 26);
    const start = pc + 30 + label + zip.readUInt16LE(pc + 28);
    expect(start + comp).toBeLessThanOrEqual(zip.length);
    const name = zip.toString("ascii", pc + 30, pc + 30 + label);
    expect(name).toMatch(/^(?:antes\.rbxmx|depois\.rbxmx|verificacao\.json|LEIA-ME\.txt|CREDITOS\.txt|LICENSE\.txt)$/);
    const value = inflateRawSync(zip.subarray(start, start + comp), { maxOutputLength: 96_000 });
    expect(value).toHaveLength(size);
    expect(files.has(name)).toBe(false);
    files.set(name, value);
    pc = start + comp;
  }
  expect(zip.readUInt32LE(pc)).toBe(0x02014b50);
  return files;
}

function countClasses(xml: string) {
  const found: Record<string, number> = {};
  for (const match of xml.matchAll(/<Item class="([^"]+)"/g)) {
    const cls = match[1];
    found[cls] = (found[cls] ?? 0) + 1;
  }
  expect(Object.keys(found).every((key) => ["ScreenGui","Frame","UICorner","TextLabel","TextButton","UITextSizeConstraint","ScrollingFrame","UIListLayout"].includes(key))).toBe(true);
  expect(found.ScreenGui).toBe(1);
  expect(xml).not.toMatch(/rbxasset|https?:\/\/|Script|BinaryString|ProtectedString|RemoteEvent|SourceAssetId/i);
  return found;
}

it("conta quatro famílias de UX, com fases antes/depois agrupadas", () => {
  expect(batch).toHaveLength(4);
  expect(new Set(batch.map((r) => r.rule)).size).toBe(4);
  expect(new Set(batch.flatMap((r) => [r.membersSha256["antes.rbxmx"], r.membersSha256["depois.rbxmx"]])).size).toBe(8);
});

for (const row of batch) {
  it("serve os dois ScreenGui estáticos e os dados de verificação: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["ux"]);
    expect(entry?.license).toBe("MIT");
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.downloadUrl).toBe(row.file);
    expect(entry?.previewUrl).toBe(row.preview);
    expect(hash(await readFile("public" + row.preview))).toBe(row.previewSha256);

    const path = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const response = await assetDownload(new NextRequest(path), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await response.arrayBuffer());
    expect(zip).toHaveLength(row.bytes);
    expect(hash(zip)).toBe(row.sha256);
    const members = unpack(zip);
    expect([...members.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [name, sha] of Object.entries(row.membersSha256)) {
      const value = members.get(name);
      if (!value) throw new Error("Arquivo ausente: " + name);
      expect(hash(value)).toBe(sha);
    }
    expect(members.get("LICENSE.txt")?.toString("utf8")).toContain("Copyright (c) 2026 Roblox UI Checker contributors");
    expect(members.get("CREDITOS.txt")?.toString("utf8")).toContain(row.sourceUrl);
    const before = members.get("antes.rbxmx")?.toString("utf8");
    const after = members.get("depois.rbxmx")?.toString("utf8");
    if (!before || !after) throw new Error("Modelo estático ausente");
    expect(countClasses(before)).toEqual(row.beforeClasses);
    expect(countClasses(after)).toEqual(row.afterClasses);
    const data = JSON.parse(members.get("verificacao.json")?.toString("utf8") ?? "{}");
    expect(data.ruleFrom).toBe(row.rule);
    if (row.rule === "SMALL_TOUCH_TARGET") {
      expect(data.before.button).toEqual([30, 24]);
      expect(data.after.button).toEqual([84, 48]);
      expect(before).toMatch(/<XO>30<\/XO>\s*<YS>0<\/YS>\s*<YO>24<\/YO>/);
      expect(after).toMatch(/<XO>84<\/XO>\s*<YS>0<\/YS>\s*<YO>48<\/YO>/);
    }
    if (row.rule === "TEXT_SCALED_UNBOUNDED") {
      expect(before).toContain('<bool name="TextScaled">true</bool>');
      expect(before).not.toContain('class="UITextSizeConstraint"');
      expect(after).toContain('class="UITextSizeConstraint"');
      expect(after).toContain('<bool name="TextWrapped">true</bool>');
      expect(data.after.constraint).toEqual([15, 24]);
    }
    if (row.rule === "SCROLL_CANVAS_MANUAL") {
      expect(before).toContain('<token name="AutomaticCanvasSize">0</token>');
      expect(after).toContain('<token name="AutomaticCanvasSize">2</token>');
      expect(data.before.rowCount).toBe(7);
      expect(data.after.rowCount).toBe(7);
      expect(data.after.estimatedContentHeight).toBe(357);
      expect(after).toContain('<string name="Name">Missao_07</string>');
    }
    if (row.rule === "ROOT_OUTSIDE_VIEWPORT") {
      expect(before).toContain("<XO>800</XO>");
      expect(after).toContain('<token name="ScreenInsets">2</token>');
      expect(after).toContain('<Vector2 name="AnchorPoint">');
      expect(data.before.viewports.map((v: { inside: boolean }) => v.inside)).toEqual([false, false, false, true]);
      expect(data.after.viewports.map((v: { inside: boolean }) => v.inside)).toEqual([true, true, true, true]);
    }
  });
}
