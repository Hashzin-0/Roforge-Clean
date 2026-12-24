import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import batch from "../../skills/external/curadoria-ashexplained-20261221.json";
import { getCatalogArchive, getCatalogEntry, getCatalogFile, getCatalogIndex } from "./catalog";

it("entrega seis skills de design Roblox com licença e procedência", async () => {
  const sha = (bytes: string) => createHash("sha256").update(bytes).digest("hex");
  const listed = (await getCatalogIndex()).filter(item => item.category === "Design e operação Roblox · AshExplained");
  expect(listed).toHaveLength(6);
  expect(new Set(batch.map(row => row.files["SKILL.md"])).size).toBe(6);
  expect(batch.filter(row => row.toolingOptional)).toHaveLength(2);
  for (const row of batch) {
    const item = await getCatalogEntry("skill", row.slug);
    expect(item?.origin).toBe("external");
    expect(item?.author).toBe("AshExplained");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(row.sourceUrl).toContain(row.sourceCommit);
    expect(item?.downloadUrl).toContain("file?path=SKILL.md");
    expect(item?.note).toContain("Licença MIT");
    expect(item?.installCommands ?? []).toHaveLength(0);
    for (const [path, hash] of Object.entries(row.files)) {
      const file = await getCatalogFile("skill", row.slug, path);
      expect(file?.content).toBeDefined();
      expect(sha(file!.content)).toBe(hash);
    }
    const license = await getCatalogFile("skill", row.slug, "LICENSE.txt");
    expect(license?.content).toContain("Copyright (c) 2026 AshExplained");
    const bytes = await getCatalogArchive("skill", row.slug);
    expect(bytes?.subarray(0, 2).toString()).toBe("PK");
    expect(bytes?.includes(Buffer.from("LICENSE.txt"))).toBe(true);
    expect(bytes?.includes(Buffer.from("SOURCE.md"))).toBe(true);
  }
}, 30000);
