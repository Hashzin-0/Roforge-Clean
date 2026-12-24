import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import batch from "../../skills/external/curadoria-creatordocs-cenarios-20261221.json";
import { getCatalogArchive, getCatalogEntry, getCatalogFile, getCatalogIndex } from "./catalog";

it("entrega três procedimentos CC BY 4.0 de cenários Roblox", async () => {
  const sha = (body: string) => createHash("sha256").update(body).digest("hex");
  expect((await getCatalogIndex("skill")).filter(x => x.category === "Cenários Roblox · Guias de produção")).toHaveLength(3);
  expect(new Set(batch.map(row => row.files["SKILL.md"])).size).toBe(3);
  for (const row of batch) {
    const item = await getCatalogEntry("skill", row.slug);
    expect(item?.origin).toBe("external");
    expect(item?.note).toContain("CC-BY-4.0");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.downloadUrl).toContain("file?path=SKILL.md");
    expect(item?.installCommands ?? []).toHaveLength(0);
    for (const [file, digest] of Object.entries(row.files)) {
      const body = (await getCatalogFile("skill", row.slug, file))?.content;
      expect(body).toBeDefined();
      expect(sha(body!)).toBe(digest);
      if (file === "SOURCE.md") {
        expect(body).toContain("Roblox Corporation e colaboradores");
        expect(body).toContain(row.licenseUrl);
        expect(body).toContain(row.sourceUrl);
      }
    }
    const zip = await getCatalogArchive("skill", row.slug);
    expect(zip?.subarray(0, 2).toString()).toBe("PK");
    for (const file of Object.keys(row.files)) expect(zip?.includes(Buffer.from(file))).toBe(true);
  }
}, 30000);
