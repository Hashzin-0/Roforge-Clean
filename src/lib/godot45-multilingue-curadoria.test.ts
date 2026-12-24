import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../skills/external/curadoria-godot45-multilingue-terreno-parallax-audio-cena-20261222.json";
import { getCatalogEntry } from "./catalog";
import { GET as getMarkdown } from "./server/api-route-handlers/v3/catalog/skill/[slug]/file/route";
import { GET as getArchive } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

const digest = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const markers = ["Connect", "repeat_size", "sidechain", "PackedScene"];

it("preserva o manifesto histórico dos quatro procedimentos Godot 4.5", () => {
  expect(batch.items).toHaveLength(4);
  expect(new Set(batch.items.map((i) => i.slug)).size).toBe(4);
  expect(new Set(batch.items.map((i) => i.filesSha256["SKILL.md"])).size).toBe(4);
  expect(batch.license).toBe("CC-BY-3.0");
  expect(batch.sourceVersion).toBe("4.5");
  expect(batch.translationLanguages).toEqual(["zh-CN", "ja"]);
  expect(batch.translationCommit).toMatch(/^[a-f0-9]{40}$/);
  expect(batch.sourceLanguage).toBe("en");
  expect(batch.adaptationLanguage).toBe("pt-BR");
  expect(batch.sourceFiles["LICENSE.txt"].sha256).toMatch(/^[a-f0-9]{64}$/);
});

for (const [i, row] of batch.items.entries()) {
  it("verifica integridade histórica e indisponibilidade ativa: " + row.slug, async () => {
    const names = ["LICENSE.txt", "SKILL.md", "SOURCE.md"] as const;
    const folder = "skills/external/roblox-production/" + row.slug + "/";
    const md = await readFile(folder + "SKILL.md", "utf8");
    expect(md).toContain(markers[i]);
    expect(md).toContain("name: " + row.slug);
    expect(await getCatalogEntry("skill", row.slug)).toBeNull();
    expect(row.language === "ja" || row.language === "zh-CN").toBe(true);
    expect(row.topicTranslationSha256).toMatch(/^[a-f0-9]{64}$/);
    const url = "https://localhost/api/v3/catalog/skill/" + row.slug;
    const res = await getMarkdown(new NextRequest(url + "/file"), { params: Promise.resolve({ slug: row.slug }) });
    expect(res.status).toBe(404);
    const zip = await getArchive(new NextRequest(url + "/archive"), { params: Promise.resolve({ kind: "skill", slug: row.slug }) });
    expect(zip.status).toBe(404);
    for (const name of names) {
      expect(digest(await readFile(folder + name))).toBe(row.filesSha256[name]);
    }
    expect(row.filesSha256["LICENSE.txt"]).toBe(batch.sourceFiles["LICENSE.txt"].sha256);
  });
}
