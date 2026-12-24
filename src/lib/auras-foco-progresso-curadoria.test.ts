import {existsSync as legacyVaultExists} from "node:fs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../skills/external/curadoria-auras-foco-progresso-20261222.json";
import { getCatalogEntry, getCatalogFile } from "./catalog";
import { GET as archive } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

it("separa a bancada de criação e o revisor passivo da aura de interface", () => {
  expect(batch.catalogProfiles.map(p => p.kind)).toEqual(["skill", "agent"]);
  expect(new Set(batch.catalogProfiles.map(p => p.sourceUrl)).size).toBe(2);
  for (const row of batch.catalogProfiles) {
    expect(row.license).toBe("CC-BY-4.0");
    expect(row.executedInStudio).toBe(false);
    expect(row.references.some(ref => ref.path.endsWith("/ParticleEmitter2D.yaml"))).toBe(true);
    expect(row.dedup.nearest[0]?.score).toBeLessThan(0.18);
  }
});

for (const row of batch.catalogProfiles) {
  it("exporta Markdown documental e ZIP sem instalação: " + row.slug, async () => {
    const kind = row.kind === "agent" ? "agent" : "skill";
    const file = kind === "agent" ? "AGENT.md" : "SKILL.md";
    const entry = await getCatalogEntry(kind, row.slug);
    expect(entry?.files?.map(x => x.path).sort()).toEqual([file, "LICENSE.txt", "SOURCE.md"].sort());
    expect(entry?.installCommands ?? []).toEqual([]);
    const content = (await getCatalogFile(kind, row.slug, file))?.content ?? "";
    expect(content.split("---")[1]).not.toMatch(/^(tools|hooks|commands|permissions|model):/m);
    for (const m of row.markers) expect(content).toContain(m);
    for (const [name, h] of Object.entries(row.files)) {
      const f = await getCatalogFile(kind, row.slug, name);
      expect(createHash("sha256").update(f?.content ?? "").digest("hex")).toBe(h);
    }
    const reply = await archive(new NextRequest("https://roforge.local/api/v3/catalog/" + kind + "/" + row.slug + "/archive"), { params: Promise.resolve({ kind, slug: row.slug }) });
    expect(reply.status).toBe(200);
    expect(reply.headers.get("content-type")).toBe("application/zip");
    expect(Buffer.from(await reply.arrayBuffer()).subarray(0, 4).toString("hex")).toBe("504b0304");
  });
}

it.skipIf(!legacyVaultExists("vaults/doom/index.json"))("indexa a nota no Doom, sem contabilizá-la como cofre externo", async () => {
  const path = "24 Catalogo/Creator Hub - Aura HUD de foco e progresso.md";
  const bytes = await readFile("vaults/doom/content/" + path);
  const idx = JSON.parse(await readFile("vaults/doom/index.json", "utf8")) as { path: string; size: number; kind: string }[];
  expect(idx.filter(row => row.path === path)).toEqual([{ path, size: bytes.length, kind: "text" }]);
  for (const p of batch.catalogProfiles) expect(bytes.toString()).toContain("/catalogo/" + p.kind + "/" + p.slug);
});
