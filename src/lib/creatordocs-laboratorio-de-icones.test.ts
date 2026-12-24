import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, it, vi } from "vitest";
import batch from "../../skills/external/curadoria-laboratorio-criacao-icones-20261222.json";
import { getCatalogEntry } from "./catalog";
import { getVaultEntry } from "./resource-catalog";
import { getLocalVaultNotes, readDoomMountedNote } from "./doom-mounted-vaults";
import { archiveVantaFiles, readVantaFile } from "./vault-files";

vi.mock("next/cache", () => ({
  unstable_cache: (callback: (...args: unknown[]) => unknown) => callback,
}));

it("catalogou uma skill e um agente de revisão sem permissões ou arquivos executáveis", async () => {
  for (const r of batch.catalogProfiles) {
    const kind = r.kind === "skill" ? "skill" : "agent";
    const entry = await getCatalogEntry(kind, r.slug);
    expect(entry?.sourceUrl).toBe(r.sourceUrl);
    expect(entry?.note).toContain("CC-BY-4.0");
    const names = Object.keys(r.files).sort();
    expect(entry?.files?.map(f => f.path).sort()).toEqual(names);
    for (const [filename, hash] of Object.entries(r.files)) {
      const raw = await readFile("skills/external/roblox-production/" + r.slug + "/" + filename);
      expect(createHash("sha256").update(raw).digest("hex")).toBe(hash);
      if (filename === "SKILL.md" || filename === "AGENT.md") {
        expect(raw.toString("utf8").split("---")[1]).not.toMatch(/^(permissions|hooks|commands|tools):/m);
        expect(raw.toString()).toContain("150");
      }
    }
  }
});

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("o cofre de criação entrega três exercícios individuais, ZIP inerte e nota montável no Doom", async () => {
  expect(await getVaultEntry(batch.vault)).toMatchObject({ license: "CC-BY-4.0", documentCount: 3, itemCount: 6, delivery: "local-markdown-v1" });
  const notes = await getLocalVaultNotes(batch.vault, 6);
  expect(notes.every(row => row.kind === "text" && /\.(md|txt)$/.test(row.path))).toBe(true);
  for (const source of batch.sourceNotes) {
    const raw = await readVantaFile(batch.vault, source.path);
    expect(raw).not.toBeNull();
    expect(createHash("sha256").update(raw!).digest("hex")).toBe(source.sha256);
    expect((await readDoomMountedNote(batch.vault, source.path, 6))?.toString()).toContain(source.title);
  }
  const zip = await archiveVantaFiles(batch.vault, 1);
  expect(zip?.subarray(0, 4).toString("hex")).toBe("504b0304");
  expect(zip?.includes(Buffer.from("LICENCA-CC-BY-4.0.txt"))).toBe(true);
  const doom = await readFile("vaults/doom/index.json", "utf8");
  expect(doom).toContain("24 Catalogo/Laboratorio de criacao de icones no Roblox Studio.md");
  expect(batch.otherReferences.length).toBe(4);
});
