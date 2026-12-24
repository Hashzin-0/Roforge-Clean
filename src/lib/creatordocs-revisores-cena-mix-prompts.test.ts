import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { getCatalogEntry } from "./catalog";
import { GET as getMarkdown } from "./server/api-route-handlers/v3/catalog/agent/[slug]/file/route";
import { GET as getArchive } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

describe("perfis de revisão Creator Hub para cena, mixagem e prompts concorrentes", () => {
 for (const slug of [
  "creatordocs-animacao-cancelamento-revisao",
  "creatordocs-soundgroup-restauracao-revisao",
  "creatordocs-prompts-concorrentes-revisao",
 ]) {
  it(`entrega Markdown e ZIP textual para ${slug}`, async () => {
   const path = `skills/external/roblox-production/${slug}/`;
   const markdown = await readFile(path + "AGENT.md", "utf8");
   expect(markdown.split("---")[1]).not.toMatch(/^(tools|hooks|memory|model|command|permissions):/m);
   const entry = await getCatalogEntry("agent", slug);
   expect(entry?.content).toBe(markdown);
   expect(entry?.files?.map(file => file.path).sort()).toEqual(["AGENT.md", "LICENSE.txt", "SOURCE.md"]);
   expect(entry?.sourceUrl).toContain("/Roblox/creator-docs/blob/ee698cc691486d4f20a726559c1bcf5b1940e3ef/");
   const route = `https://localhost/api/v3/catalog/agent/${slug}`;
   const res = await getMarkdown(new NextRequest(route + "/file"), { params: Promise.resolve({ slug }) });
   expect(res.status).toBe(200);
   expect(await res.text()).toBe(markdown);
   const zip = await getArchive(new NextRequest(route + "/archive"), { params: Promise.resolve({ kind: "agent", slug }) });
   expect(zip.status).toBe(200);
   expect(zip.headers.get("content-type")).toContain("application/zip");
   const bytes = Buffer.from(await zip.arrayBuffer());
   expect(bytes.readUInt32LE(0)).toBe(0x04034b50);
   for (const name of ["AGENT.md", "LICENSE.txt", "SOURCE.md"]) {
    expect(bytes.includes(Buffer.from(`${slug}/${name}`))).toBe(true);
   }
  });
 }
});
