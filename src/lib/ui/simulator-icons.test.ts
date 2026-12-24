import { describe, expect, it } from "vitest";
import { iconPalettes, simulatorIcons, simulatorIconSvg } from "./simulator-icons";

describe("simulator icons", () => {
  it("provides unique, self-contained drawings for every palette", () => {
    expect(new Set(simulatorIcons.map(([id]) => id)).size).toBe(simulatorIcons.length);
    for (const [id] of simulatorIcons) for (const palette of Object.keys(iconPalettes) as (keyof typeof iconPalettes)[]) {
      const svg = simulatorIconSvg(id, palette);
      expect(svg).toContain("<svg");
      expect(svg).toContain("</svg>");
      expect(svg).not.toMatch(/<script|https?:\/\/(?!www\.w3\.org)/i);
      expect(svg).toContain(iconPalettes[palette].main);
    }
  });
  it("bounds outline width", () => {
    expect(simulatorIconSvg("coin", "classic", 100)).toContain('stroke-width="7"');
    expect(simulatorIconSvg("coin", "classic", NaN)).toContain('stroke-width="4"');
  });
});
