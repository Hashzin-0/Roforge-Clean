import { expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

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
  ["ian-schreiber-design-prototipos-playtests", 8, 11, "CC-BY-3.0-US", "LICENCA-CC-BY-3.0-US.txt"],
  ["khronos-gltf-pipeline-3d-roblox", 8, 11, "CC-BY-4.0", "LICENCA-CC-BY-4.0.txt"],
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
    expect(entries.every((file) => file.kind === "text" && /.(md|txt)$/.test(file.path) && file.size < 2_000_000 && !file.path.split("/").some((p) => p.startsWith(".")))).toBe(true);
    const home = await readVantaFile(slug, "00 Start Here/Home.md");
    expect(home?.toString("utf8")).toContain(vault?.title);
    expect(resolveVaultWikilinks(home?.toString("utf8") ?? "", slug, entries)).toContain("/catalogo/vault/" + slug + "/arquivo/");
    expect(await readVantaFile(slug, "../doom/index.json")).toBeNull();
    expect(await readVantaFile(slug, ".obsidian/plugins/example/main.js")).toBeNull();
    expect(await readVantaFile(slug, "manifest.json")).toBeNull();
    const manifest = JSON.parse(await readFile("vaults/" + slug + "/manifest.json", "utf8")) as
      { notes: Array<{path: string; author: string; license: string; sourceCommit: string; sourceUrl: string; sha256: string}> };
    expect(manifest.notes).toHaveLength(notes);
    for (const note of manifest.notes) {
      const body = await readVantaFile(slug, note.path);
      expect(body).not.toBeNull();
      expect(note.author).toBe(vault?.author);
      expect(note.license).toBe(license);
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
  });
}
