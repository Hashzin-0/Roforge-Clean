import { readFile, access } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { getVaultIndex, getVaultEntry } from "./resource-catalog";

describe("catálogo de Vaults independente", () => {
  it("preserva os cofres individuais e exclui os dois acervos removidos", async () => {
    const catalog = JSON.parse(await readFile("vaults/catalog.json", "utf8")) as {slug: string; delivery?: string}[];
    const live = await getVaultIndex();
    expect(live.map(v => v.slug)).toEqual(catalog.map(v => v.slug));
    expect(await getVaultEntry("doom")).toBeNull();
    expect(await getVaultEntry("vanta-v2-5")).toBeNull();
    for (const vault of catalog.filter(v => v.delivery === "local-markdown-v1")) {
      await access("vaults/" + vault.slug + "/index.json");
    }
  });
});
