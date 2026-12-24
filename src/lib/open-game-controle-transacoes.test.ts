import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { getCatalogEntry } from "./catalog";
import { GET as getMarkdown } from "./server/api-route-handlers/v3/catalog/skill/[slug]/file/route";
import { GET as getArchive } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

describe("oito skills MIT de corrida, transações e controle", () => {
  for (const suffix of ["ghost-line", "durability-economy", "moving-platform", "visual-novel-ui",
    "fall-rules", "rest-site", "roster-select", "vehicle-mount"]) {
    const slug = "open-game-" + suffix;
    it("entrega texto, licença e fonte de " + slug, async () => {
      const base = "skills/external/roblox-production/" + slug + "/";
      const expected = await readFile(base + "SKILL.md", "utf8");
      expect(expected).toContain("## Roblox: proposta de verificação");
      expect(expected.split("---")[1]).not.toMatch(/^(tools|hooks|model|command|permissions):/m);
      const entry = await getCatalogEntry("skill", slug);
      expect(entry?.content).toBe(expected);
      expect(entry?.sourceUrl).toContain("/blob/cdd133e8fd71b45fb519c49cd3532b1bed3ec83c/");
      expect(entry?.files?.map((file) => file.path).sort()).toEqual(["LICENSE.txt", "SKILL.md", "SOURCE.md"]);
      const route = "https://example.test/api/v3/catalog/skill/" + slug;
      const md = await getMarkdown(new NextRequest(route + "/file"), { params: Promise.resolve({ slug }) });
      expect(md.status).toBe(200);
      expect(await md.text()).toBe(expected);
      const zip = await getArchive(new NextRequest(route + "/archive"), { params: Promise.resolve({ slug, kind: "skill" }) });
      expect(zip.status).toBe(200);
      expect(zip.headers.get("content-type")).toContain("application/zip");
      const raw = Buffer.from(await zip.arrayBuffer());
      expect(raw.readUInt32LE(0)).toBe(0x04034b50);
      for (const file of ["SKILL.md", "LICENSE.txt", "SOURCE.md"]) expect(raw.includes(Buffer.from(slug + "/" + file))).toBe(true);
      expect(await readFile(base + "LICENSE.txt", "utf8")).toMatch(/^MIT License/);
      expect(await readFile(base + "SOURCE.md", "utf8")).toMatch(/SHA-256 `[a-f0-9]{64}`/);
    });
  }
});
