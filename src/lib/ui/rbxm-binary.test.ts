import { afterEach, describe, expect, it, vi } from "vitest";
import { exportRbxmBinary } from "./rbxm-binary";

/* Lightweight DOM fixture for the binary writer; browser XML parsing is native. */
type FixtureElement = Element & { children: FixtureElement[] };
function element(tag: string, children: FixtureElement[] = [], content = "", attributes: Record<string, string> = {}): FixtureElement {
  return {
    tagName: tag, children, textContent: content,
    getAttribute: (name: string) => attributes[name] ?? null
  } as unknown as FixtureElement;
}
function value(tag: string, name: string, text: string) {
  return element(tag, [], text, { name });
}
function item(className: string, name: string, descendants: FixtureElement[] = []) {
  return element("Item", [
    element("Properties", [value("string", "Name", name), ...(className === "ModuleScript" ?
      [value("ProtectedString", "Source", "return { enabled = true }")] : [])]),
    ...descendants
  ], "", { class: className });
}
function mockDom(roots: FixtureElement[]) {
  const source = element("roblox", roots);
  class MockDOMParser {
    parseFromString() {
      return { documentElement: source, querySelector: () => null } as unknown as Document;
    }
  }
  vi.stubGlobal("DOMParser", MockDOMParser);
}
afterEach(() => vi.unstubAllGlobals());

describe("RBXM binary serializer", () => {
  it("writes Roblox model magic and INST/PROP/PRNT/END chunks for a script package", () => {
    mockDom([item("Folder", "RoforgePackage", [item("Folder", "ReplicatedStorage", [
      item("ModuleScript", "PanelFactory")
    ])])]);
    const output = exportRbxmBinary("<roblox version='4'/>");
    const decoded = new TextDecoder().decode(output);
    const view = new DataView(output.buffer, output.byteOffset, output.byteLength);
    expect(decoded.slice(0, 8)).toBe("<roblox!");
    expect([...output.slice(8, 14)]).toEqual([0x89, 0xff, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(view.getUint16(14, true)).toBe(0);
    expect(view.getUint32(16, true)).toBe(2);
    expect(view.getUint32(20, true)).toBe(3);
    expect(decoded).toContain("INST");
    expect(decoded).toContain("PROP");
    expect(decoded).toContain("PRNT");
    expect(decoded).toContain("END");
    expect(decoded).toContain("return { enabled = true }");
    expect(decoded).toContain("RoforgePackage");
  });

  it("rejects unsupported binary property types instead of generating a misleading file", () => {
    const unsupported = element("Item", [element("Properties", [
      value("string", "Name", "Invalid"), value("UnsupportedType", "Custom", "data")
    ])], "", { class: "Folder" });
    mockDom([unsupported]);
    expect(() => exportRbxmBinary("<roblox/>")).toThrow("ainda não suporta");
  });

  it("rejects documents without model instances", () => {
    mockDom([]);
    expect(() => exportRbxmBinary("<roblox/>")).toThrow("Nenhuma instância");
  });
});
