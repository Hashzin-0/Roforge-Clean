import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import pack from "../../assets/curadoria-feedback-av-foco-chegada.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (b: Buffer) => createHash("sha256").update(b).digest("hex");

function members(archive: Buffer) {
  const rows = new Map<string, Buffer>();
  for (let off = 0; off + 30 <= archive.length && archive.readUInt32LE(off) === 0x04034b50;) {
    const method = archive.readUInt16LE(off + 8);
    const size = archive.readUInt32LE(off + 18);
    const nameLength = archive.readUInt16LE(off + 26);
    const extraLength = archive.readUInt16LE(off + 28);
    const path = archive.toString("utf8", off + 30, off + 30 + nameLength);
    const start = off + 30 + nameLength + extraLength;
    expect(path).toMatch(/^[A-Za-z0-9_.-]+$/);
    expect(start + size).toBeLessThanOrEqual(archive.length);
    expect(rows.has(path)).toBe(false);
    if (method !== 0 && method !== 8) throw Error("unexpected ZIP method");
    const compressed = archive.subarray(start, start + size);
    rows.set(path, method === 0 ? compressed : inflateRawSync(compressed));
    off = start + size;
  }
  return rows;
}

it("vincula um sinal visual e um som independente ao fato correto, sem autoplay", () => {
  expect(pack.states).toHaveLength(2);
  expect(pack.audio).toHaveLength(2);
  expect(pack.audio.map(e => e.event)).toEqual(pack.states.map(e => e.event));
  expect(new Set(pack.audio.map(m => m.source)).size).toBe(2);
  expect(new Set(pack.audio.map(m => m.pcm16kSha256)).size).toBe(2);
  expect(pack.integration).toMatchObject({modelInteractive: false, autoPlay: false, eventOwnsVisual: true, matchSameEventForAudio: true});
  expect(pack.integration.muted).toContain("rótulo");
  expect(pack.integration.sourceUnavailable).toContain("descarte o som");
  expect(pack.integration.reduceMotion).toContain("fixos");
  expect(pack.studioPlaytest).toBe(false);
  expect(pack.robloxUpload).toBe(false);
  for (const m of pack.audio) {
    expect(m.license).toBe("CC0-1.0");
    expect(m.licenseUrl).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
    expect(m.pageSHA256).toMatch(/^[0-9a-f]{64}$/);
    expect(m.timingOffline.firstRmsWindowMs).toBeLessThanOrEqual(m.timingOffline.prominentRmsWindowMs);
    expect(m.timingOffline.prominentRmsWindowMs).toBeLessThan(m.timingOffline.decodedDurationMs);
  }
});

it("entrega e audita a interface editável e as quatro mídias inertes do ZIP", async () => {
  const entry = await getAssetEntry(pack.slug);
  expect(entry).toMatchObject({categories: ["ux"], license: "CC0-1.0", downloadUrl: pack.zip, previewUrl: pack.preview, sizeBytes: pack.archiveBytes});
  const response = await assetDownload(new NextRequest("https://roforge.local/api/v3.5/assets/" + pack.slug + "/download"), pack.slug);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toMatch(/zip/);
  const b = Buffer.from(await response.arrayBuffer());
  expect(digest(b)).toBe(pack.archiveSha256);
  const a = members(b);
  expect(a.size).toBe(Object.keys(pack.members).length);
  for (const [path, hash] of Object.entries(pack.members)) {
    const content = a.get(path);
    if (!content) throw Error("arquivo faltando: " + path);
    expect(digest(content)).toBe(hash);
  }
  const native = a.get("Painel-Feedback.rbxmx")?.toString() ?? "";
  expect(native).toContain('class="ScreenGui"');
  expect(native).not.toMatch(/rbxasset|ProtectedString|class="[^"<>]*(?:Script|Sound|HttpService|RemoteEvent|AudioPlayer|ModuleScript)|<Content/);
  for (const state of pack.states) {
    expect(native).toContain(state.status);
    expect(native).toContain(state.caption);
  }
  const credits = a.get("CREDITOS.txt")?.toString() ?? "";
  for (const m of pack.audio) {
    expect(credits).toContain(m.author);
    expect(credits).toContain(m.source);
    const bytes = a.get(m.audioFile);
    expect(bytes?.length).toBe(m.bytes);
    expect(bytes?.subarray(0, 3).toString("ascii") === "ID3" || bytes?.[0] === 255).toBe(true);
  }
  for (const image of pack.visual.pngs) {
    expect(a.get(image.path)?.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  }
  const preview = await readFile("public" + pack.preview);
  expect(preview.subarray(8,12).toString("ascii")).toBe("WEBP");
  expect(digest(preview)).toBe(pack.previewSha256);
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("mantém a nota de conhecimento indexada no Doom", async () => {
  const note = "24 Catalogo/Feedback AV Roblox - foco-chegada.md";
  const b = await readFile("vaults/doom/content/" + note);
  const index = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as Array<{path: string; kind: string; size: number}>;
  expect(index.filter(row => row.path === note)).toEqual([{path: note, kind: "text", size: b.length}]);
  expect(b.toString()).toContain("Sem scripts");
});
