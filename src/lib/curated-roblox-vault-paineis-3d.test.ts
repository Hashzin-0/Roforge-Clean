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

const slug = "creatorhub-paineis-3d-roblox-hud-e-mundo";
const home = "00 Start Here/Home.md";
const sha = (content: Buffer) => createHash("sha256").update(content).digest("hex");

function unzip(parts: Buffer[]) {
  const files = new Map<string, Buffer>();
  for (const zip of parts) {
    let pos = 0;
    while (pos + 30 <= zip.length && zip.readUInt32LE(pos) === 0x04034b50) {
      const method = zip.readUInt16LE(pos + 8);
      const size = zip.readUInt32LE(pos + 18);
      const nameLength = zip.readUInt16LE(pos + 26);
      const extraLength = zip.readUInt16LE(pos + 28);
      const name = zip.toString("utf8", pos + 30, pos + 30 + nameLength);
      const start = pos + 30 + nameLength + extraLength;
      const end = start + size;
      expect(end).toBeLessThanOrEqual(zip.length);
      expect(files.has(name)).toBe(false);
      if (method !== 0 && method !== 8) throw Error("Método de ZIP desconhecido");
      files.set(name, method === 8 ? inflateRawSync(zip.subarray(start, end)) : zip.subarray(start, end));
      pos = end;
    }
  }
  return files;
}

it("entrega um único cofre inerte com trilha de autoria e licença por nota", async () => {
  const vault = await getVaultEntry(slug);
  expect(vault).toMatchObject({ delivery: "local-markdown-v1", documentCount: 4, itemCount: 7, license: "CC-BY-4.0", redistribution: "permitted" });
  const entries = await getVantaFiles(slug);
  expect(entries).toHaveLength(7);
  expect(entries.every(row => row.kind === "text" && /\.(md|txt)$/.test(row.path) && !row.path.split("/").some(p => p.startsWith(".")))).toBe(true);
  expect(await readVantaFile(slug, "manifest.json")).toBeNull();
  expect(await readVantaFile(slug, "../doom/index.json")).toBeNull();
  const manifest = JSON.parse(await readFile("vaults/" + slug + "/manifest.json", "utf8")) as {
    licenseSha256: string;
    notes: Array<{ path: string; sha256: string; author: string; license: string; sourceCommit: string; sourceUrl: string; sourcePublicUrl: string }>;
  };
  const license = await readVantaFile(slug, "LICENCA-CC-BY-4.0.txt");
  if (!license) throw Error("Faltou a licença");
  expect(sha(license)).toBe(manifest.licenseSha256);
  expect(manifest.notes).toHaveLength(4);
  expect(new Set(manifest.notes.map(n => n.sourceUrl)).size).toBe(4);
  for (const n of manifest.notes) {
    const note = await readVantaFile(slug, n.path);
    if (!note) throw Error("Nota ausente: " + n.path);
    expect(sha(note)).toBe(n.sha256);
    expect(n.author).toBe(vault?.author);
    expect(n.license).toBe("CC-BY-4.0");
    expect(n.sourceUrl).toContain(n.sourceCommit);
    expect(note.toString("utf8")).toContain(n.sourcePublicUrl);
  }
  expect(resolveVaultWikilinks((await readVantaFile(slug, home))?.toString("utf8") ?? "", slug, entries)).toContain("/catalogo/vault/" + slug + "/arquivo/");
});

it("preserva texto e hash no ZIP avulso e no feed individual", async () => {
  const parts = await getVantaArchiveParts(slug);
  expect(parts).toEqual([expect.objectContaining({ number: 1, fileCount: 7 })]);
  const zip = await archiveVantaFiles(slug, 1);
  if (!zip) throw Error("ZIP avulso ausente");
  expect(zip.readUInt32LE(0)).toBe(0x04034b50);
  expect(zip.length).toBeLessThan(MAX_VAULT_ZIP_RESPONSE_BYTES);
  const sync = await getSyncSnapshot("vault", slug);
  const all = unzip([zip]);
  expect(sync?.files).toHaveLength(7);
  expect(all.size).toBe(7);
  for (const item of sync?.files ?? []) {
    const raw = await readVantaFile(slug, item.path);
    if (!raw) throw Error("Arquivo ausente: " + item.path);
    expect(item.sha256).toBe(sha(raw));
    expect(all.get(slug + "/" + item.path)).toEqual(raw);
    expect(await readSyncText("vault", slug, item.path)).toEqual(raw);
  }
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("monta no Doom, mantém os 18 wikilinks e preserva as notas no ZIP e no sync", async () => {
  const sync = await getSyncSnapshot("vault", "doom");
  const prefix = mountPath(slug, "");
  const mounted = sync?.files.filter(i => i.path.startsWith(prefix));
  expect(mounted).toHaveLength(7);
  const archives = await Promise.all((await getVantaArchiveParts("doom")).filter(p => p.integrated).map(p => archiveVantaFiles("doom", p.number)));
  const rawArchives = archives.map(part => {
    if (!part) throw Error("Parte montada ausente");
    return part;
  });
  const offline = unzip(rawArchives);
  const local = await getVantaFiles(slug);
  const targets = new Set(local.map(row => row.path));
  let links = 0;
  for (const entry of mounted ?? []) {
    const raw = await readVantaFile("doom", entry.path);
    if (!raw) throw Error("Nota do Doom ausente: " + entry.path);
    expect(sha(raw)).toBe(entry.sha256);
    expect(offline.get("doom/" + entry.path)).toEqual(raw);
    expect(await readSyncText("vault", "doom", entry.path)).toEqual(raw);
    if (!entry.path.endsWith(".md")) continue;
    const file = await readVantaFile(slug, entry.path.slice(prefix.length));
    expect(file).not.toBeNull();
    for (const m of (file?.toString("utf8") ?? "").matchAll(/\[\[([^|\]]+)(?:\|[^\]]+)?\]\]/g)) {
      const target = m[1] + ".md";
      expect(targets.has(target)).toBe(true);
      expect(raw.toString("utf8")).toContain("[[" + mountPath(slug, target) + "|");
      links += 1;
    }
  }
  expect(links).toBe(18);
  expect((await readVantaFile("doom", "24 Catalogo/Cofre Roblox - Painéis 3D, HUD e interfaces no mundo.md"))?.toString("utf8")).toContain(prefix);
}, 30_000);
