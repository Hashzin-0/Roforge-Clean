import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../skills/external/curadoria-creatordocs-diagnosticos-documentais-roblox-20261222.json";
import { getCatalogEntry, getCatalogFile } from "./catalog";
import { GET as markdownRoute } from "./server/api-route-handlers/v3/catalog/agent/[slug]/file/route";
import { GET as archiveRoute } from "./server/api-route-handlers/v3/catalog/[kind]/[slug]/archive/route";

const sha = (text: string) => createHash("sha256").update(text).digest("hex");

const profiles = batch.catalogProfiles;

it("mantém quatro definições para Roblox sob CC BY 4.0 e suas referências primárias", () => {
  expect(profiles).toHaveLength(4);
  expect(profiles.every(r => r.license === "CC-BY-4.0")).toBe(true);
  expect(profiles.every(r => r.lexicalDedup.legacyAgentFilesChecked === 85)).toBe(true);
  expect(profiles.every(r => r.lexicalDedup.score < 0.05)).toBe(true);
  expect(new Set(profiles.map(r => r.sourceGitBlobSha1)).size).toBe(4);
  expect(new Set(profiles.map(r => r.sourceFragmentSha256)).size).toBe(4);
  expect(new Set(profiles.map((r) => r.slug)).size).toBe(4);
  expect(new Set(profiles.map((r) => r.reference.path)).size).toBe(4);
  expect(new Set(profiles.map((r) => r.files["AGENT.md"])).size).toBe(4);
});

for (const row of profiles) {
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
      if (name === "LICENSE.txt") expect(item?.content).toContain("Attribution 4.0 International");
      if (name === "SOURCE.md") {
        expect(item?.content).toContain(row.sourceSha256);
        expect(item?.content).toContain(row.sourceGitBlobSha1);
        expect(item?.content).toContain(row.sourceFragmentSha256);
        expect(item?.content).toContain(row.copyright);
      }
    }
    const url = "https://example.test/api/v3/catalog/agent/" + slug;
    const file = await markdownRoute(new NextRequest(url + "/file"), { params: Promise.resolve({ slug }) });
    expect(file.status).toBe(200);
    const txt = await file.text();
    expect(sha(txt)).toBe(row.files["AGENT.md"]);
    expect(txt.split("---")[1]).not.toMatch(/^(tools|hooks|command|permissions|model|sandbox_mode|disallowedTools):/m);
    expect(txt).not.toMatch(/mcp__|https?:\/\/|javascript:/i);
    const archive = await archiveRoute(new NextRequest(url + "/archive"), { params: Promise.resolve({ kind: "agent", slug }) });
    expect(archive.status).toBe(200);
    expect(archive.headers.get("content-type")).toContain("application/zip");
    const zip = Buffer.from(await archive.arrayBuffer());
    expect(zip.readUInt32LE(0)).toBe(0x04034b50);
    for (const path of Object.keys(row.files)) expect(zip.includes(Buffer.from(slug + "/" + path))).toBe(true);
  });
}
