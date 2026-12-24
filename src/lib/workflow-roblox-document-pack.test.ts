import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import evidence from "../../assets/curadoria-fichas-workflow-roblox-20261222.json";
import { assetDownload } from "./server/catalog-domain-api";
import { getAssetEntry } from "./resource-catalog";

const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("entrega fichas textuais Roblox com links fechados e sem dependência de extensão", async () => {
  expect(await getAssetEntry(evidence.item.slug)).toMatchObject({ origin: "own", categories: ["ux"], license: "CC0-1.0" });
  const url = "https://roforge.local/api/v3.5/assets/" + evidence.item.slug + "/download";
  const res = await assetDownload(new NextRequest(url), evidence.item.slug);
  expect(res.status).toBe(200);
  const zip = Buffer.from(await res.arrayBuffer());
  expect(sha(zip)).toBe(evidence.zipSha256);
  const files = new Map<string, Buffer>();
  for (let i = 0; i + 30 <= zip.length && zip.readUInt32LE(i) === 0x04034b50;) {
    expect(zip.readUInt16LE(i + 8)).toBe(8);
    const n = zip.readUInt16LE(i + 26);
    const name = zip.toString("ascii", i + 30, i + 30 + n);
    const start = i + 30 + n + zip.readUInt16LE(i + 28);
    const end = start + zip.readUInt32LE(i + 18);
    expect(end).toBeLessThanOrEqual(zip.length);
    expect(name).toMatch(/^[\da-z-]+\.(?:md|txt)$|^LICENSE\.txt$/);
    expect(files.has(name)).toBe(false);
    files.set(name, inflateRawSync(zip.subarray(start, end), { maxOutputLength: 20000 }));
    i = end;
  }
  expect(files.size).toBe(evidence.fileCount);
  for (const [key, hash] of Object.entries(evidence.members)) expect(sha(files.get(key)!)).toBe(hash);
  const links = new Set<string>();
  for (const [key, bytes] of files) {
    if (!key.endsWith(".md")) continue;
    const s = bytes.toString("utf8");
    expect(s).not.toMatch(/<script|obsidian:\/\/|\{\{|!\[|```/i);
    for (const match of s.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
      if (match[1].startsWith("https://")) expect(match[1]).toBe(evidence.technicalReference);
      else {
        expect(files.has(match[1])).toBe(true);
        links.add(key + ":" + match[1]);
      }
    }
  }
  expect(links.size).toBe(evidence.linksVerified);
  expect(files.get("04-exemplo-r6.md")?.toString()).toContain("Não há execução, captura ou validação de playtest");
  const note = "24 Catalogo/Roforge - Fichas de procedência e aceitação Roblox.md";
  const bytes = await readFile("vaults/doom/content/" + note);
  const index = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as { path: string; size: number; kind: string }[];
  expect(index.filter(i => i.path === note)).toEqual([{ path: note, size: bytes.length, kind: "text" }]);
});
