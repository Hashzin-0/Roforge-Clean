import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { getCatalogEntry } from "./catalog";
import { GET as getMarkdown } from "./server/api-route-handlers/v3/catalog/agent/[slug]/file/route";
import { GET as getArchive } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

describe("perfis de revisão para console, cenário e rede", () => {
 for (const slug of [
  "mrcalderon-console-gauntlet-review",
  "mrcalderon-cenario-transferencia-review",
  "mrcalderon-reconciliacao-movimento-review",
 ]) {
  it(`entrega Markdown e ZIP textual para ${slug}`, async () => {
   const path = `skills/external/roblox-production/${slug}/`;
   const markdown = await readFile(path + "AGENT.md", "utf8");
   const entry = await getCatalogEntry("agent", slug);
   expect(entry?.content).toBe(markdown);
   expect(entry?.files?.map(file => file.path).sort()).toEqual(["AGENT.md", "LICENSE.txt", "SOURCE.md"]);
   expect(entry?.sourceUrl).toContain("/MRCalderon3D/everything-game-dev-code/blob/a483ba7850f0081f0d47247e3bf67f4a3d4709c8/");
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
