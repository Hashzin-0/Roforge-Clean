import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../skills/external/curadoria-fog-continuidade-versoes-fontes-20261222.json";
import { getCatalogEntry, getCatalogFile } from "./catalog";
import { GET as markdownRoute } from "./server/api-route-handlers/v3/catalog/agent/[slug]/file/route";
import { GET as archiveRoute } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

const sha = (text: string) => createHash("sha256").update(text).digest("hex");

it("mantém três definições e três fontes primárias distintas sob MIT", () => {
  expect(batch).toHaveLength(3);
  expect(new Set(batch.map((r) => r.slug)).size).toBe(3);
  expect(new Set(batch.map((r) => r.sourcePath)).size).toBe(3);
  expect(new Set(batch.map((r) => r.files["AGENT.md"])).size).toBe(3);
});

for (const row of batch) {
  it("entrega Markdown e ZIP editorialmente atribuídos: " + row.slug, async () => {
    const slug = row.slug;
    const entry = await getCatalogEntry("agent", slug);
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.content).toContain(row.qualityMarker);
    expect(entry?.installCommands ?? []).toHaveLength(0);
    expect(entry?.files?.map((f) => f.path).sort()).toEqual(["AGENT.md", "LICENSE.txt", "SOURCE.md"]);
    for (const [name, hash] of Object.entries(row.files)) {
      const item = await getCatalogFile("agent", slug, name);
      expect(sha(item?.content ?? "")).toBe(hash);
      if (name === "LICENSE.txt") expect(item?.content).toContain("FoG Studios");
      if (name === "SOURCE.md") {
        expect(item?.content).toContain(row.sourceSha256);
        expect(item?.content).toContain(row.licenseUrl);
      }
    }
    const url = "https://example.test/api/v3/catalog/agent/" + slug;
    const file = await markdownRoute(new NextRequest(url + "/file"), { params: Promise.resolve({ slug }) });
    expect(file.status).toBe(200);
    const txt = await file.text();
    expect(sha(txt)).toBe(row.files["AGENT.md"]);
    expect(txt.split("---")[1]).not.toMatch(/^(tools|hooks|command|permissions|model):/m);
    const archive = await archiveRoute(new NextRequest(url + "/archive"), { params: Promise.resolve({ kind: "agent", slug }) });
    expect(archive.status).toBe(200);
    expect(archive.headers.get("content-type")).toContain("application/zip");
    const zip = Buffer.from(await archive.arrayBuffer());
    expect(zip.readUInt32LE(0)).toBe(0x04034b50);
    for (const path of Object.keys(row.files)) expect(zip.includes(Buffer.from(slug + "/" + path))).toBe(true);
  });
}
