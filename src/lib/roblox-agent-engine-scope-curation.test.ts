import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, it } from "vitest";
import audit from "../../skills/external/auditoria-escopo-agentes-engines-20261222.json";
import { getCatalogArchive, getCatalogEntry, getCatalogFile, getCatalogIndex } from "./catalog";

const sha = (bytes: string | Buffer) => createHash("sha256").update(bytes).digest("hex");
const root = process.cwd();
const folder = "skills/external/roblox-production";

it("retira os nove slugs de outras engines do catálogo, sem apagar seus arquivos", async () => {
  expect(audit.decisions).toHaveLength(9);
  expect(audit.count.netActive).toBe(audit.substitutes.length - audit.decisions.length);
  const known = new Set((await getCatalogIndex()).map((item) => item.slug));
  for (const record of audit.decisions) {
    expect(known.has(record.slug), record.slug).toBe(false);
    expect(await getCatalogEntry("agent", record.slug)).toBeNull();
    expect(await getCatalogArchive("agent", record.slug)).toBeNull();
    for (const [name, digest] of Object.entries(record.localHistoricalFiles)) {
      expect(sha(await readFile(join(root, folder, record.slug, name)))).toBe(digest);
    }
  }
  expect(known.has("donchitos-audio-director")).toBe(true);
  expect(known.has("donchitos-writer")).toBe(true);
});


for (const record of audit.substitutes) {
  it("entrega um substituto distinto e atribuído: " + record.slug, async () => {
    const { slug } = record;
    const detail = await getCatalogEntry("agent", slug);
    expect(detail?.sourceUrl).toBe(record.sourceUrl);
    expect(detail?.content).toContain(record.qualityMarker);
    expect(detail?.installCommands ?? []).toHaveLength(0);
    expect(detail?.content?.split("---")[1]).not.toMatch(/^(tools|hooks|permissions|model):/m);
    expect(detail?.files?.map((item) => item.path).sort()).toEqual(["AGENT.md","LICENSE.txt","SOURCE.md"]);
    expect(detail?.downloadUrl).toBe("/api/v3/catalog/agent/" + slug + "/file");
    const archive = await getCatalogArchive("agent", slug);
    expect(archive?.subarray(0, 2).toString()).toBe("PK");
    for (const [name, digest] of Object.entries(record.files)) {
      expect(sha((await getCatalogFile("agent", slug, name))?.content ?? "")).toBe(digest);
      expect(archive?.includes(Buffer.from(slug + "/" + name))).toBe(true);
    }
  });
}
