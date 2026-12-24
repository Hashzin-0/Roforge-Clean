import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../skills/external/curadoria-alterlab-revisao-20261221.json";
import { getCatalogArchive, getCatalogEntry, getCatalogFile, getCatalogIndex } from "./catalog";
import { GET as downloadAgent } from "./server/api-route-handlers/v3/catalog/agent/[slug]/file/route";
import earlier from "../../skills/external/curadoria-agentes-engines-20261221.json";

it("entrega duas fichas de revisão e uma skill de pós-mortem", async () => {
  const sha = (body: string) => createHash("sha256").update(body).digest("hex");
  expect(batch.filter(row => row.kind === "agent")).toHaveLength(2);
  expect(batch.filter(row => row.kind === "skill")).toHaveLength(1);
  const listings = await getCatalogIndex("agent");
  for (const row of batch) {
    const kind = row.kind === "agent" ? "agent" : "skill";
    const item = await getCatalogEntry(kind, row.slug);
    expect(item?.sourceUrl).toBe(row.sourceUrl);
    expect(item?.note).toContain("Licença MIT");
    expect(item?.installCommands ?? []).toHaveLength(0);
    for (const [file, digest] of Object.entries(row.files)) {
      const body = (await getCatalogFile(kind, row.slug, file))?.content;
      expect(body).toBeDefined();
      expect(sha(body!)).toBe(digest);
      if (file === "SOURCE.md") expect(body).toContain(row.sourceUrl);
      if (file === "AGENT.md" || file === "SKILL.md") {
        expect(body).not.toMatch(/^(tools|allowed-tools|model):/m);
      }
    }
    const zip = await getCatalogArchive(kind, row.slug);
    expect(zip?.subarray(0, 2).toString()).toBe("PK");
    expect(zip?.includes(Buffer.from("LICENSE.txt"))).toBe(true);
  }
  for (const row of batch.filter(row => row.kind === "agent")) {
    const route = "/api/v3/catalog/agent/" + row.slug + "/file";
    expect(listings.find(item => item.slug === row.slug)?.downloadUrl).toBe(route);
    expect((await getCatalogEntry("agent", row.slug))?.downloadUrl).toBe(route);
    const res = await downloadAgent(new NextRequest("https://example.test" + route), {
      params: Promise.resolve({slug: row.slug}),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(res.headers.get("content-disposition")).toBe('attachment; filename="AGENT.md"');
    expect(await res.text()).toBe((await getCatalogFile("agent", row.slug, "AGENT.md"))?.content);
  }
  for(const row of earlier){
    expect(listings.some(item=>item.slug===row.slug)).toBe(false);
    const response=await downloadAgent(new NextRequest("https://example.test/api/v3/catalog/agent/"+row.slug+"/file"),{params:Promise.resolve({slug:row.slug})});
    expect(response.status).toBe(404);
  }
  const unlisted = await downloadAgent(
    new NextRequest("https://example.test/api/v3/catalog/agent/fog-roblox-ux-designer/file"),
    {params: Promise.resolve({slug: "fog-roblox-ux-designer"})},
  );
  expect(unlisted.status).toBe(404);
}, 40_000);
