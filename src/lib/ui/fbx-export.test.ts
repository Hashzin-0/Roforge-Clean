import { describe, expect, it } from "vitest";
import { createDefaultDocument } from "./editor-document";
import { DEFAULT_SPATIAL3D, createSpatialPart } from "./editor3d";
import { exportFbx } from "./fbx-export";

const utf8 = (value: Uint8Array) => new TextDecoder().decode(value);

describe("FBX geometry export", () => {
  it("writes a binary FBX 7400 header and valid nonempty mesh structures", () => {
    const result = exportFbx(createDefaultDocument());
    const data = result.data;
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    expect(utf8(data.slice(0, 20))).toBe("Kaydara FBX Binary  ");
    expect([...data.slice(20, 23)]).toEqual([0, 26, 0]);
    expect(view.getUint32(23, true)).toBe(7400);
    expect(result.meshCount).toBe(1);
    expect(data.length).toBeGreaterThan(500);
    expect(utf8(data)).toContain("PolygonVertexIndex");
    expect(utf8(data)).toContain("LayerElementNormal");
    expect(utf8(data)).toContain("LayerElementUV");
    expect(result.warnings.join(" ")).toContain("plano");
  });

  it("exports the main panel and secondary 3D parts independently", () => {
    const document = createDefaultDocument();
    document.spatial3d = { ...DEFAULT_SPATIAL3D };
    document.spatialParts = [createSpatialPart(1), createSpatialPart(2)];
    const result = exportFbx(document);
    expect(result.meshCount).toBe(3);
    const source = utf8(result.data);
    expect(source).toContain("Geometry::PanelPart");
    expect(source).toContain("Model::ReliefPart1");
    expect(source).toContain("Model::ReliefPart2");
    expect(source).toContain("Material::PanelPart");
    expect(result.warnings.join(" ")).toContain("Luau");
  });

  it("keeps numeric material channels and native geometry isolated from source code", () => {
    const document = createDefaultDocument();
    document.spatial3d = { ...DEFAULT_SPATIAL3D, partName: "TestPanel" };
    document.motion = [];
    const first = exportFbx(document);
    const second = exportFbx(document);
    expect(first.data).toEqual(second.data);
    expect(utf8(first.data)).toContain("TestPanel");
    expect(utf8(first.data)).not.toContain("RoforgeUI.client");
    expect(utf8(first.data)).not.toContain("ModuleScript");
  });
});
