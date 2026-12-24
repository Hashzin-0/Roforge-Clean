import { describe, expect, it } from "vitest";
import { formatUdim2Scale, normalizeUdim2Number, parseUdim2ScaleInput } from "./udim2-input";

describe("Roblox UDim2 compact Scale input", () => {
  it("applies a single value to both X and Y", () => {
    expect(parseUdim2ScaleInput("0.5")).toEqual({ x: 0.5, y: 0.5 });
    expect(parseUdim2ScaleInput(" 0.5 ")).toEqual({ x: 0.5, y: 0.5 });
    expect(parseUdim2ScaleInput(".5")).toEqual({ x: 0.5, y: 0.5 });
  });

  it("preserves independently entered X and Y values", () => {
    expect(parseUdim2ScaleInput("0.5,0.1")).toEqual({ x: 0.5, y: 0.1 });
    expect(parseUdim2ScaleInput("0.5, 0.1")).toEqual({ x: 0.5, y: 0.1 });
  });

  it("rejects incomplete, malformed, and non-finite values", () => {
    expect(parseUdim2ScaleInput("")).toBeNull();
    expect(parseUdim2ScaleInput("0.5,")).toBeNull();
    expect(parseUdim2ScaleInput(",0.5")).toBeNull();
    expect(parseUdim2ScaleInput("0.5,0.1,0.2")).toBeNull();
    expect(parseUdim2ScaleInput("Infinity")).toBeNull();
    expect(parseUdim2ScaleInput("abc")).toBeNull();
  });

  it("normalizes excessive floating-point precision to six decimal places", () => {
    expect(normalizeUdim2Number(0.5157282451788584)).toBe(0.515728);
    expect(parseUdim2ScaleInput("0.5157282451788584")).toEqual({ x: 0.515728, y: 0.515728 });
    expect(formatUdim2Scale(0.5157282451788584)).toBe("0.515728");
    expect(parseUdim2ScaleInput("0.5")).toEqual({ x: 0.5, y: 0.5 });
  });

  it("keeps zero empty in the compact field", () => {
    expect(formatUdim2Scale(0)).toBe("");
    expect(formatUdim2Scale(-0)).toBe("");
  });
});
