import { describe, expect, it } from "vitest";
import { engineJsonSchemas } from "./api-json-schemas";
describe("Schemas JSON para agentes e SDKs", () => {
  it("representa todas as operações 2D sem Parts ou câmera", () => {
    const schema = engineJsonSchemas("2d");
    const variants = schema.$defs.UiApiOperation.oneOf as Array<{ properties: { op: { const: string } } }>;
    const names = variants.map(item => item.properties.op.const);
    expect(names).toContain("setMotion");
    expect(names).toContain("setProperty");
    expect(names).not.toContain("addPart");
    expect(schema.$defs.UiApiCreate.properties).not.toHaveProperty("spatial3d");
    expect(schema.$defs.UiNode).toHaveProperty("type", "object");
  });
  it("exibe operações espaciais na Engine 3D", () => {
    const schema = engineJsonSchemas("3d");
    const variants = schema.$defs.UiApiOperation.oneOf as Array<{ properties: { op: { const: string } } }>;
    expect(variants.map(item => item.properties.op.const)).toContain("setCamera");
    expect(variants.map(item => item.properties.op.const)).toContain("addPart");
    expect(schema.$defs.UiApiCreate.properties).toHaveProperty("spatial3d");
    expect(JSON.stringify(schema).length).toBeGreaterThan(10000);
  });
});
