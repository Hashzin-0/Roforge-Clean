import {readFile} from "node:fs/promises";
import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import batch from "../../skills/external/curadoria-agentes-engines-20261221.json";
import { getCatalogArchive, getCatalogEntry, getCatalogFile, getCatalogIndex } from "./catalog";

it("conserva cinco agentes de outras engines apenas no histórico", async () => {
  const sha = (body: string) => createHash("sha256").update(body).digest("hex");
  expect(batch).toHaveLength(5);
  expect(new Set(batch.map(row => row.sourceSha256)).size).toBe(5);
  expect((await getCatalogIndex("agent")).some(item => batch.some(row => row.slug === item.slug))).toBe(false);
  for (const row of batch) {
    expect(await getCatalogEntry("agent", row.slug)).toBeNull();
    expect(await getCatalogArchive("agent", row.slug)).toBeNull();
    expect(await getCatalogFile("agent", row.slug, "AGENT.md")).toBeNull();
    for (const [path, hash] of Object.entries(row.files)) {
      const body = await readFile("skills/external/roblox-production/"+row.slug+"/"+path,"utf8");
      expect(sha(body)).toBe(hash);
      if (path === "AGENT.md") {
        expect(body).toContain("name: " + row.slug);
        expect(body).not.toMatch(/^tools:|^model:/m);
      }
    }
  }
}, 30000);
