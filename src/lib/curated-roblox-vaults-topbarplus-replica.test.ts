import {existsSync as legacyVaultExists} from "node:fs";
import { expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { mountPath } from "./doom-mounted-vaults";
import { getSyncSnapshot, readSyncText } from "./server/resource-sync-feed";

vi.mock("next/cache", () => ({
  unstable_cache: (callback: (...args: unknown[]) => unknown) => callback,
}));

import { getVaultEntry } from "./resource-catalog";
import {
  archiveVantaFiles,
  getVantaArchiveParts,
  getVantaFiles,
  MAX_VAULT_ZIP_RESPONSE_BYTES,
  readVantaFile,
  resolveVaultWikilinks,
} from "./vault-files";

const caseRows = [
  ["topbarplus-icones-e-acessos-roblox", 3, 6, "MPL-2.0 + crédito TopbarPlus", "LICENCA-MPL-2.0-e-credito-TopbarPlus.txt"],
  ["replica-estado-assinado-roblox", 3, 6, "Apache-2.0", "LICENCA-Apache-2.0.txt"],
] as const;

for (const [slug, notes, files, license, licensePath] of caseRows) {
  it("entrega cofre Obsidian opt-in, inerte e fechado: " + slug, async () => {
    const vault = await getVaultEntry(slug);
    expect(vault?.delivery).toBe("local-markdown-v1");
    expect(vault?.license).toBe(license);
    expect(vault?.redistribution).toBe("permitted");
    expect(vault?.documentCount).toBe(notes);
    expect(vault?.itemCount).toBe(files);
    const entries = await getVantaFiles(slug);
    expect(entries).toHaveLength(files);
    expect(entries.every((file) => file.kind === "text" && /\.(md|txt)$/.test(file.path) && file.size < 2_000_000 && !file.path.split("/").some((p) => p.startsWith(".")))).toBe(true);
    const home = await readVantaFile(slug, "00 Start Here/Home.md");
    expect(home?.toString("utf8")).toContain(vault?.title);
    expect(resolveVaultWikilinks(home?.toString("utf8") ?? "", slug, entries)).toContain("/catalogo/vault/" + slug + "/arquivo/");
    expect(await readVantaFile(slug, "../doom/index.json")).toBeNull();
    expect(await readVantaFile(slug, ".obsidian/plugins/example/main.js")).toBeNull();
    expect(await readVantaFile(slug, "manifest.json")).toBeNull();
    const manifest = JSON.parse(await readFile("vaults/" + slug + "/manifest.json", "utf8")) as
      { notes: Array<{path: string; author: string; license: string; sourceCommit: string; sourceUrl: string; sha256: string}>; licenseSha256: string };
    expect(manifest.notes).toHaveLength(notes);
    const licenseText = await readVantaFile(slug, licensePath);
    if (!licenseText) throw Error("licença ausente");
    expect(createHash("sha256").update(licenseText).digest("hex")).toBe(manifest.licenseSha256);
    if (license.startsWith("MPL")) expect(licenseText.toString()).toContain("TopbarPlus Credit");
    for (const note of manifest.notes) {
      const body = await readVantaFile(slug, note.path);
      expect(body).not.toBeNull();
      expect(note.author).toBe(vault?.author);
      expect(note.license).toBe(license);
      if (license.startsWith("MPL")) expect(body?.toString()).toContain("Crédito: TopbarPlus");
      expect(note.sourceUrl).toContain(note.sourceCommit);
      expect(createHash("sha256").update(body ?? "").digest("hex")).toBe(note.sha256);
    }
    expect(await getVantaArchiveParts(slug)).toEqual([expect.objectContaining({ number: 1, fileCount: files })]);
    const archive = await archiveVantaFiles(slug, 1);
    expect(archive?.readUInt32LE(0)).toBe(0x04034b50);
    expect(archive?.length).toBeLessThan(MAX_VAULT_ZIP_RESPONSE_BYTES);
    expect(archive?.includes(Buffer.from(slug + "/00 Start Here/Home.md"))).toBe(true);
    expect(archive?.includes(Buffer.from(licensePath))).toBe(true);
    expect(await archiveVantaFiles(slug, 2)).toBeNull();
    if (!archive) throw Error("ZIP individual ausente");
    const decoded = extractMountedParts([archive]);
    const snapshot = await getSyncSnapshot("vault", slug);
    expect(snapshot?.files).toHaveLength(files);
    for (const path of entries.map(file => file.path)) {
      const raw = await readVantaFile(slug, path);
      if (!raw) throw Error("arquivo indisponível: " + path);
      expect(decoded.get(slug + "/" + path)).toEqual(raw);
      expect(await readSyncText("vault", slug, path)).toEqual(raw);
      expect(snapshot?.files.find(item => item.path === path)?.sha256).toBe(createHash("sha256").update(raw).digest("hex"));
    }
  });
}

function extractMountedParts(parts: Buffer[]) {
  const files = new Map<string, Buffer>();
  for (const zip of parts) {
    let offset = 0;
    while (offset + 30 <= zip.length && zip.readUInt32LE(offset) === 0x04034b50) {
      const method = zip.readUInt16LE(offset + 8);
      const size = zip.readUInt32LE(offset + 18);
      const nameLength = zip.readUInt16LE(offset + 26);
      const extraLength = zip.readUInt16LE(offset + 28);
      const name = zip.toString("utf8", offset + 30, offset + 30 + nameLength);
      const start = offset + 30 + nameLength + extraLength;
      const end = start + size;
      expect(end).toBeLessThanOrEqual(zip.length);
      expect(files.has(name)).toBe(false);
      if (method !== 0 && method !== 8) throw Error("método ZIP não suportado pelo teste");
      files.set(name, method === 8 ? inflateRawSync(zip.subarray(start, end)) : zip.subarray(start, end));
      offset = end;
    }
  }
  return files;
}

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("os novos guias montam no Doom e preservam bytes na leitura, no ZIP e no sync", async () => {
  const sync = await getSyncSnapshot("vault", "doom");
  if (!sync) throw Error("feed textual do Doom ausente");
  const parts = (await getVantaArchiveParts("doom")).filter(part => part.integrated);
  if (!parts.length) throw Error("parte integrada ZIP do Doom ausente");
  const archives = await Promise.all(parts.map(part => archiveVantaFiles("doom", part.number)));
  const offline = extractMountedParts(archives.map(archive => {
    if (!archive) throw Error("falha no ZIP do Doom");
    return archive;
  }));
  for (const [slug, , files] of caseRows) {
    const prefix = mountPath(slug, "");
    const rows = sync.files.filter(item => item.path.startsWith(prefix));
    expect(rows).toHaveLength(files);
    for (const item of rows) {
      const web = await readVantaFile("doom", item.path);
      if (!web) throw Error("nota montada ausente " + item.path);
      expect(web.length).toBe(item.bytes);
      expect(createHash("sha256").update(web).digest("hex")).toBe(item.sha256);
      expect(await readSyncText("vault", "doom", item.path)).toEqual(web);
      expect(offline.get("doom/" + item.path)).toEqual(web);
    }
    const home = await readVantaFile("doom", mountPath(slug, "00 Start Here/Home.md"));
    expect(home?.toString("utf8")).toContain("[[" + prefix);
    expect(await readSyncText("vault", "doom", mountPath(slug, "manifest.json"))).toBeNull();
  }
}, 30_000);
