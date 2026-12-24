import { describe, expect, it } from "vitest";
import { createDefaultDocument } from "./editor-document";
import { DEFAULT_GAMEPLAY_CAMERA, DEFAULT_SPATIAL3D, createSpatialPart } from "./editor3d";
import { studioExportDocument } from "./studio-export";
import { UiDocumentSchema } from "./schema";
import { exportRbxmx } from "./rbxmx-export";
import { createStudioPreview } from "./studio-preview";

describe("studio export targets", () => {
  it("preserves the working document when exporting a ScreenGui", () => {
    const doc = { ...createDefaultDocument(), spatial3d: { ...DEFAULT_SPATIAL3D }, gameplayCamera: DEFAULT_GAMEPLAY_CAMERA };
    const flat = studioExportDocument(doc, "2d");
    expect(flat.spatial3d).toBeUndefined();
    expect(flat.gameplayCamera).toBeUndefined();
    expect(doc.spatial3d).toBeDefined();
    expect(exportRbxmx(flat).xml).not.toContain('class="Part"');
  });
  it("adds a default Part for a spatial export without modifying the source", () => {
    const doc = createDefaultDocument();
    const spatial = studioExportDocument(doc, "3d");
    expect(UiDocumentSchema.safeParse(spatial).success).toBe(true);
    expect(spatial.spatial3d?.rotation).toEqual(DEFAULT_SPATIAL3D.rotation);
    expect(exportRbxmx(spatial).xml).toContain('class="Part"');
    expect(doc.spatial3d).toBeUndefined();
  });
  it("exports the editable preview in both targets", () => {
    const doc = createStudioPreview();
    for (const target of ["2d", "3d"] as const) {
      const output = studioExportDocument(doc, target);
      expect(UiDocumentSchema.safeParse(output).success).toBe(true);
      expect(exportRbxmx(output).xml).toContain("Estação Ígnea");
    }
  });
  it("filters references to secondary parts in 2D", () => {
    const part = createSpatialPart(1);
    const doc = { ...createDefaultDocument(), spatialParts: [part], spatialMode: "hybrid" as const,
      responsive: [{ nodeId: part.nodes[0].id, minWidth: 0, maxWidth: 800, orientation: "any" as const, properties: { Visible: true } }] };
    expect(studioExportDocument(doc, "2d").responsive).toEqual([]);
    const result = UiDocumentSchema.safeParse(studioExportDocument(doc, "3d"));
    expect(result.success, JSON.stringify(result.success ? [] : result.error.issues)).toBe(true);
  });
});
