import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import inventory from "../../assets/curadoria-kit-cidade-convivencia-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
it("mantém seis modelos distintos com autoria e licença originais", async () => {
  expect(inventory.items).toHaveLength(6);
  expect(new Set(inventory.items.map(i => i.positionSha256)).size).toBe(6);
  expect(inventory.originalGlbs).toBe(true);
  expect(inventory.studioTested).toBe(false);
  expect(inventory.sourceCommit).toMatch(/^[0-9a-f]{40}$/);
  const license = await readFile("public" + inventory.licenseFile);
  const citation = await readFile("public" + inventory.citationFile);
  expect(sha(license)).toBe(inventory.licenseSha256);
  expect(sha(citation)).toBe(inventory.citationSha256);
  expect(license.toString()).toContain("CC0 1.0 Universal");
  expect(citation.toString()).toContain("license: CC0-1.0");
});
for (const r of inventory.items) {
  it("entrega GLB original e autocontido para " + r.slug, async () => {
    const item = await getAssetEntry(r.slug);
    expect(item?.categories).toEqual(["3d"]);
    expect(item?.format).toBe("GLB");
    expect(item?.license).toBe("CC0-1.0");
    expect(item?.sourceUrl).toBe(r.sourceUrl);
    expect(item?.author).toBe("Kayque Rotondo e Cláudia Dias Roxinol");
    expect(item?.previewUrl).toBe(r.preview);
    const preview = await readFile("public" + r.preview);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(sha(preview)).toBe(r.previewSha256);
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + r.slug + "/download"), r.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("model/gltf-binary");
    expect(response.headers.get("content-length")).toBe(String(r.bytes));
    const glb = Buffer.from(await response.arrayBuffer());
    expect(sha(glb)).toBe(r.sha256);
    expect(glb.toString("ascii", 0, 4)).toBe("glTF");
    expect(glb.readUInt32LE(4)).toBe(2);
    expect(glb.readUInt32LE(8)).toBe(glb.length);
    const at = 20 + glb.readUInt32LE(12);
    expect(glb.toString("ascii", 16, 20)).toBe("JSON");
    expect(glb.toString("ascii", at + 4, at + 8)).toBe("BIN\u0000");
    const doc = JSON.parse(glb.toString("utf8", 20, at));
    expect(doc.images).toBeUndefined();
    expect(doc.animations).toBeUndefined();
    expect(doc.buffers).toHaveLength(1);
    expect(doc.buffers[0].uri).toBeUndefined();
    expect(doc.meshes).toHaveLength(r.meshes);
    expect(r.triangles).toBeLessThanOrEqual(1500);
  });
}
