import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import batch from "../../skills/external/curadoria-creatordocs-avatar-20261221.json";
import { getCatalogArchive, getCatalogEntry, getCatalogFile, getCatalogIndex } from "./catalog";

it("entrega três procedimentos de avatar com atribuição CC BY 4.0", async () => {
  const sha = (body: string) => createHash("sha256").update(body).digest("hex");
  expect((await getCatalogIndex("skill")).filter(x => x.category === "Avatar Roblox · Guias de produção")).toHaveLength(3);
  expect(new Set(batch.map(row => row.files["SKILL.md"])).size).toBe(3);
  for (const row of batch) {
    const item = await getCatalogEntry("skill", row.slug);
    expect(item?.origin).toBe("external");
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.note).toContain("CC-BY-4.0");
    expect(item?.downloadUrl).toContain("file?path=SKILL.md");
    expect(item?.installCommands ?? []).toHaveLength(0);
    for (const [file, digest] of Object.entries(row.files)) {
      const body = (await getCatalogFile("skill", row.slug, file))?.content;
      expect(body).toBeDefined();
      expect(sha(body!)).toBe(digest);
      if (file === "SOURCE.md") {
        expect(body).toContain("Roblox Corporation e colaboradores");
        expect(body).toContain(row.licenseUrl);
        for (const reference of row.references) expect(body).toContain(reference.url);
      }
    }
    const zip = await getCatalogArchive("skill", row.slug);
    expect(zip?.subarray(0, 2).toString()).toBe("PK");
    expect(zip?.includes(Buffer.from("LICENSE.txt"))).toBe(true);
    expect(zip?.includes(Buffer.from("SOURCE.md"))).toBe(true);
  }
}, 30000);
