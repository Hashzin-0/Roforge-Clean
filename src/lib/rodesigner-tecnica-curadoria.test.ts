import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import batch from "../../skills/external/curadoria-rodesigner-tecnica-20261221.json";
import { getCatalogArchive, getCatalogEntry, getCatalogFile, getCatalogIndex } from "./catalog";

it("publica três técnicas independentes para Roblox sem instalação", async () => {
  const digest = (s: string) => createHash("sha256").update(s).digest("hex");
  const listed = (await getCatalogIndex()).filter(item => item.category === "Arte técnica no Roblox · RoDesignerAI");
  expect(listed).toHaveLength(3);
  expect(new Set(batch.map(row => row.sourceSha256)).size).toBe(3);
  expect(new Set(batch.map(row => row.files["SKILL.md"])).size).toBe(3);
  for (const row of batch) {
    const item = await getCatalogEntry("skill", row.slug);
    expect(item?.author).toBe("RoDesignerAI / JoCoding-Inc");
    expect(item?.origin).toBe("external");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.downloadUrl).toContain("file?path=SKILL.md");
    expect(item?.installCommands ?? []).toHaveLength(0);
    expect(item?.note).toContain("Licença MIT");
    for (const [path, sha] of Object.entries(row.files)) {
      const body = (await getCatalogFile("skill", row.slug, path))?.content;
      expect(body).toBeDefined();
      expect(digest(body!)).toBe(sha);
    }
    const content = (await getCatalogFile("skill", row.slug, "SKILL.md"))?.content;
    expect(content).toContain("name: " + row.slug);
    const license = (await getCatalogFile("skill", row.slug, "LICENSE.txt"))?.content;
    expect(license).toContain("Copyright (c) 2026 JoCoding-Inc");
    const archive = await getCatalogArchive("skill", row.slug);
    expect(archive?.subarray(0, 2).toString()).toBe("PK");
    expect(archive?.includes(Buffer.from("LICENSE.txt"))).toBe(true);
    expect(archive?.includes(Buffer.from("SOURCE.md"))).toBe(true);
    expect(await getCatalogFile("skill", row.slug, "scripts/hud_shapes.luau")).toBeNull();
  }
}, 30000);
