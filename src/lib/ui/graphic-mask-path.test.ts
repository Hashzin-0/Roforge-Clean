import { describe, expect, it } from "vitest";
import { GraphicMaskPathSchema, maskPathSvg, maskPreviewImage } from "./graphic-mask-path";
import { GraphicAppearanceSchema } from "./graphic-appearance";
import { appearanceSignature, hasGraphicTexture } from "./graphic-appearance-assets";
import { previewGraphicAppearance, nativeGraphicBackground } from "./graphic-appearance-preview";
import { UiApiOperationSchema } from "./api-operations";
import { createNodeForClass } from "./editor-document";

const square = [
  { x: 0.1, y: 0.1 }, { x: 0.9, y: 0.1 },
  { x: 0.9, y: 0.9 }, { x: 0.1, y: 0.9 }
];
const hole = [
  { x: 0.4, y: 0.4 }, { x: 0.6, y: 0.4 },
  { x: 0.6, y: 0.6 }, { x: 0.4, y: 0.6 }
];
const maskPath = { points: square, contours: [hole] };
const appearance = {
  fills: [{kind: "solid" as const, color: "#336699", opacity: 1}],
  filters: [],
  blendMode: "normal" as const, opacity: 1,
  mask: "shape" as const, maskPath, clipChildren: false
};

describe("compound and alpha graphics authoring", () => {
  it("rejects out-of-range / malformed mask points", () => {
    expect(GraphicMaskPathSchema.safeParse(maskPath).success).toBe(true);
    expect(GraphicMaskPathSchema.safeParse({ points: [{x: -1, y: 0}, ...square.slice(1)], contours: [] }).success).toBe(false);
    expect(GraphicMaskPathSchema.safeParse({ points: square, contours: [[{x: .3, y: .3}]] }).success).toBe(false);
  });
  it("retains holes, bezier handles and non-square scale in SVG", () => {
    const svg = maskPathSvg(maskPath, 800, 200);
    expect(svg).toContain("80 20");
    expect(svg).toContain("720 180");
    expect(svg.match(/ Z/g)).toHaveLength(2);
    const curve = { points: [
      {x:0,y:0,outHandle:{x:.2,y:.7}},
      {x:.8,y:1,inHandle:{x:.3,y:.6}},
      {x:1,y:0}
    ], contours: [] };
    expect(maskPathSvg(curve,100,100)).toContain(" C ");
  });
  it("builds an element-scaled SVG alpha mask, not a fixed CSS pixel path", () => {
    const preview = maskPreviewImage(maskPath);
    const svg = decodeURIComponent(preview.slice('url("data:image/svg+xml,'.length,-2));
    expect(svg).toContain('fill-rule="evenodd"');
    expect(svg).toContain('preserveAspectRatio="none"');
    expect(svg).toContain('viewBox="0 0 1000 1000"');
  });
  it("propagates new appearance fields through the existing v2/v2.2 operation", () => {
    const op = UiApiOperationSchema.parse({op:"setGraphicAppearance",nodeId:"frame-1",appearance});
    if (op.op !== "setGraphicAppearance") throw new Error("Invalid operation");
    expect(op.appearance.maskPath?.contours).toHaveLength(1);
    expect(GraphicAppearanceSchema.safeParse(appearance).success).toBe(true);
  });
  it("assigns baking to real masks and keeps resolution-aware dedup signatures", () => {
    expect(hasGraphicTexture(appearance)).toBe(true);
    expect(appearanceSignature(appearance,"#336699",800,200))
      .not.toBe(appearanceSignature(appearance,"#336699",400,100));
    expect(appearanceSignature(appearance,"#336699",800,200,0.5))
      .not.toBe(appearanceSignature(appearance,"#336699",800,200,1));
  });
  it("previews the PNG alpha source and filters without authored fills", () => {
    const alpha = {...appearance, mask:"alpha" as const, maskPath: undefined};
    expect(previewGraphicAppearance(alpha, "data:image/png;base64,aGVsbG8=").maskImage).toContain("data:image/png");
    expect(previewGraphicAppearance(alpha, "data:image/jpeg;base64,aGVsbG8=").maskImage).toBeUndefined();
    const filters = { ...appearance, mask:"none" as const, maskPath: undefined,
      fills: [], filters:[{kind:"blur" as const, radius: 6}] };
    expect(previewGraphicAppearance(filters,undefined,"rgba(1,2,3,0.5)").backgroundColor).toBe("rgba(1,2,3,0.5)");
    const node = createNodeForClass("Frame","preview-bg");
    node.properties.BackgroundColor3 = {type:"Color3",r:1,g:0,b:0};
    node.properties.BackgroundTransparency = 0.5;
    expect(nativeGraphicBackground(node)).toBe("rgba(255,0,0,0.5)");
  });
});
