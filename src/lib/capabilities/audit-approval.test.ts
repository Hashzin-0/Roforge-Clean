import { describe, expect, it } from "vitest";
import { canApproveAudit } from "./audit-approval";
import { classifyClamSignature, prepareScanInputs } from "./scan-inputs";

describe("audit verdicts", () => {
  it("allows human review of indicators only after completed scanning", () => {
    expect(canApproveAudit("review-required", { antivirus: { status: "suspicious" } })).toBe(true);
    for (const status of ["infected", "error", "disabled"])
      expect(canApproveAudit("review-required", { antivirus: { status } })).toBe(false);
    expect(canApproveAudit("blocked", { antivirus: { status: "clean" } })).toBe(false);
    expect(canApproveAudit(undefined, null)).toBe(false);
  });
  it("separates signatures, heuristics and incomplete scans", () => {
    expect(classifyClamSignature("Win.Trojan.Example")).toBe("malware");
    expect(classifyClamSignature("Heuristics.Phishing.Example")).toBe("review");
    expect(classifyClamSignature("Heuristics.Limits.Exceeded.MaxFileSize")).toBe("incomplete");
  });
  it("preserves original file identity for decoded sources", () => {
    const xml = '<roblox version="4"><Item class="Script"><Properties><ProtectedString name="Source">return &#52;2</ProtectedString></Properties></Item></roblox>';
    const inputs = prepareScanInputs([{path:"plugin.rbxmx",content:xml}]);
    expect(inputs.map(i=>i.originalIndex)).toEqual([0,0]);
    expect(inputs[1].content.toString()).toBe("return 42");
  });
});
