import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { getCatalogEntry } from "./catalog";
import { GET as getSkillMarkdown } from "./server/api-route-handlers/v3/catalog/skill/[slug]/file/route";
import { GET as getAgentMarkdown } from "./server/api-route-handlers/v3/catalog/agent/[slug]/file/route";
import { GET as getArchive } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

describe("pacotes textuais Creator Docs de idioma, rodada e área segura", () => {
  for (const [kind, slug, filename, marker] of [
    ["skill", "creatordocs-troca-idioma-painel-vivo", "SKILL.md", "LocaleId"],
    ["skill", "creatordocs-config-snapshot-transicao-rodada", "SKILL.md", "UpdateAvailable"],
    ["agent", "creatordocs-revisao-recortes-topbar", "AGENT.md", "CoreUISafeInsets"],
  ] as const) {
    it(`entrega conteúdo e fontes licenciadas para ${slug}`, async () => {
      const path = `skills/external/roblox-production/${slug}/`;
      const markdown = await readFile(path + filename, "utf8");
      expect(markdown).toContain(marker);
      expect(markdown.split("---")[1]).not.toMatch(/^(tools|hooks|memory|model|command|permissions):/m);
      const entry = await getCatalogEntry(kind, slug);
      expect(entry?.content).toBe(markdown);
      expect(entry?.sourceUrl).toContain("/Roblox/creator-docs/blob/ee698cc691486d4f20a726559c1bcf5b1940e3ef/");
      expect(entry?.files?.map((file) => file.path).sort()).toEqual([filename, "LICENSE.txt", "SOURCE.md"].sort());
      const route = `https://localhost/api/v3/catalog/${kind}/${slug}`;
      const read = kind === "skill" ? getSkillMarkdown : getAgentMarkdown;
      const res = await read(new NextRequest(route + "/file"), { params: Promise.resolve({ slug }) });
      expect(res.status).toBe(200);
      expect(await res.text()).toBe(markdown);
      const zip = await getArchive(new NextRequest(route + "/archive"), { params: Promise.resolve({ kind, slug }) });
      expect(zip.status).toBe(200);
      expect(zip.headers.get("content-type")).toContain("application/zip");
      const archive = Buffer.from(await zip.arrayBuffer());
      expect(archive.readUInt32LE(0)).toBe(0x04034b50);
      for (const name of [filename, "LICENSE.txt", "SOURCE.md"]) {
        expect(archive.includes(Buffer.from(`${slug}/${name}`))).toBe(true);
      }
      expect(await readFile(path + "LICENSE.txt", "utf8")).toMatch(/^Attribution 4\.0 International/);
      expect(await readFile(path + "SOURCE.md", "utf8")).toMatch(/SHA-256 `[a-f0-9]{64}`/);
    });
  }
});
