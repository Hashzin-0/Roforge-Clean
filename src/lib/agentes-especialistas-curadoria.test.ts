import {readFile} from "node:fs/promises";
import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import batch from "../../skills/external/curadoria-agentes-especialistas-20261221.json";
import { getCatalogArchive, getCatalogEntry, getCatalogFile, getCatalogIndex } from "./catalog";

it("mantém quatro agentes ativos e comprova a integridade da ficha de Godot arquivada", async () => {
  const sha = (bytes: string) => createHash("sha256").update(bytes).digest("hex");
  expect((await getCatalogIndex()).filter(item => item.category === "Agentes especialistas · Produção de jogos"))
    .toHaveLength(4);
  expect(new Set(batch.map(row => row.sourceCommit)).size).toBe(2);
  expect(new Set(batch.map(row => row.files["AGENT.md"])).size).toBe(5);
  for (const row of batch) {
    if(row.slug==="donchitos-godot-shader-specialist"){
      expect(await getCatalogEntry("agent",row.slug)).toBeNull();
      expect(await getCatalogArchive("agent",row.slug)).toBeNull();
      for(const [path,hash] of Object.entries(row.files)){
        const original=await readFile("skills/external/roblox-production/"+row.slug+"/"+path,"utf8");
        expect(sha(original)).toBe(hash);
      }
      continue;
    }
    const item = await getCatalogEntry("agent", row.slug);
    expect(item?.origin).toBe("external");
    expect(item?.author).toBe(row.author);
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(row.sourceUrl).toContain(row.sourceCommit);
    expect(item?.note).toContain("Licença MIT");
    expect(item?.installCommands ?? []).toHaveLength(0);
    for (const [path, hash] of Object.entries(row.files)) {
      const file = await getCatalogFile("agent", row.slug, path);
      expect(file?.content).toBeDefined();
      expect(sha(file!.content)).toBe(hash);
    }
    expect((await getCatalogFile("agent", row.slug, "LICENSE.txt"))?.content).toContain("MIT License");
    const bytes = await getCatalogArchive("agent", row.slug);
    expect(bytes?.subarray(0, 2).toString()).toBe("PK");
    for (const file of Object.keys(row.files)) {
      expect(bytes?.includes(Buffer.from(file))).toBe(true);
    }
  }
}, 30000);
