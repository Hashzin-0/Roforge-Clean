import { expect, it } from "vitest";
import production from "../../skills/external/roblox-production.json";
import { getCatalogArchive, getCatalogEntry, getCatalogFile, getCatalogIndex } from "./catalog";

const categories = new Set([
  "Desenvolvimento Roblox · comunidade",
  "Produção de jogos · multiplataforma",
  "Agentes de produção de jogos",
]);
const fixtures = production.filter((row) => categories.has(row.category ?? ""));

it("publica 32 capacidades internacionais sem duplicatas", async () => {
  const catalog = (await getCatalogIndex()).filter((row) => categories.has(row.category ?? ""));
  expect(catalog.filter((row) => row.kind === "skill")).toHaveLength(24);
  expect(catalog.filter((row) => row.kind === "agent")).toHaveLength(8);
  expect(new Set(catalog.map((row) => row.slug)).size).toBe(32);
  expect(catalog.map(({ kind, slug }) => kind + ":" + slug).sort()).toEqual(
    fixtures.map(({ kind, slug }) => kind + ":" + slug).sort(),
  );
});

it.each(fixtures)("preserva autoria, licença e ZIP: $slug", async ({ kind, slug, author }) => {
  if (kind !== "skill" && kind !== "agent") throw new Error("Tipo inesperado");
  const detail = await getCatalogEntry(kind, slug);
  expect(detail?.content).toMatch(/^---/);
  expect(detail?.author).toBe(author);
  expect(detail?.files?.some((file) => file.path === "LICENSE.txt")).toBe(true);
  if (slug.startsWith("gdev-")) {
    expect(detail?.note).toMatch(/Apache-2.0/);
    expect((await getCatalogFile(kind, slug, "NOTICE.txt"))?.content).toBeTruthy();
  }
  if (kind === "agent") expect(detail?.downloadUrl).toMatch(/^https:\/\/raw\.githubusercontent\.com\/Donchitos\//);
  expect((await getCatalogArchive(kind, slug))?.subarray(0, 2).toString()).toBe("PK");
}, 120000);
