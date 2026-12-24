import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { getCatalogEntry } from "./catalog";
import { GET as getMarkdown } from "./server/api-route-handlers/v3/catalog/skill/[slug]/file/route";
import { GET as getArchive } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

describe("skills Creator Hub para arraste responsivo, contato IK e interpolação", () => {
 for (const slug of [
  "creatordocs-uidrag-limites-redimensionamento",
  "creatordocs-ikcontrol-contato-mao-alvo",
  "creatordocs-curve-editor-comparacao-clipes",
 ]) {
  it(`entrega Markdown e ZIP textual para ${slug}`, async () => {
   const path = `skills/external/roblox-production/${slug}/`;
   const markdown = await readFile(path + "SKILL.md", "utf8");
   const entry = await getCatalogEntry("skill", slug);
   expect(entry?.content).toBe(markdown);
   expect(entry?.files?.map(file => file.path).sort()).toEqual(["LICENSE.txt", "SKILL.md", "SOURCE.md"]);
   expect(entry?.sourceUrl).toContain("/Roblox/creator-docs/blob/ee698cc691486d4f20a726559c1bcf5b1940e3ef/");
   const route = `https://localhost/api/v3/catalog/skill/${slug}`;
   const res = await getMarkdown(new NextRequest(route + "/file"), { params: Promise.resolve({ slug }) });
   expect(res.status).toBe(200);
   expect(await res.text()).toBe(markdown);
   const zip = await getArchive(new NextRequest(route + "/archive"), { params: Promise.resolve({ kind: "skill", slug }) });
   expect(zip.status).toBe(200);
   expect(zip.headers.get("content-type")).toContain("application/zip");
   const bytes = Buffer.from(await zip.arrayBuffer());
   expect(bytes.readUInt32LE(0)).toBe(0x04034b50);
   for (const name of ["LICENSE.txt", "SKILL.md", "SOURCE.md"]) {
    expect(bytes.includes(Buffer.from(`${slug}/${name}`))).toBe(true);
   }
  });
 }
});
