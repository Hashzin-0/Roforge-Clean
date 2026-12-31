import {describe,expect,it} from "vitest";
import {defaultStyle,duration} from "distortion-waves";
import {newYearDistortionGeometry,newYearDistortionSource,newYearDistortionStyle,NEW_YEAR_DISTORTION_DURATION_MS,themeWaveAccent} from "./new-year-distortion";

describe("New Year midnight Distortion Waves Center adapter",()=>{
  it("keeps the full center recipe with the active theme palette",()=>{
    const {palette,...rest}=newYearDistortionStyle("#9a3809");
    const {palette:original,...expected}=defaultStyle("center");
    expect(rest).toEqual({...expected,cornerRadius:0});
    expect(palette).not.toEqual(original);
    expect(palette.colors[0]).toEqual([154,56,9]);
    expect(themeWaveAccent("not-a-color")).toBe("#ff6a1f");
    expect(NEW_YEAR_DISTORTION_DURATION_MS).toBe(duration(defaultStyle("center"))*1000);
  });
  it("scales using the actual viewport and bounds the backing texture",()=>{
    const mobile=newYearDistortionGeometry(390,844,1.8,4096);
    expect(mobile.width*mobile.scale).toBeCloseTo(390);
    expect(mobile.height*mobile.scale).toBeCloseTo(844);
    expect(mobile.pixelWidth).toBe(702);
    expect(mobile.pixelHeight).toBe(1519);
    const desktop=newYearDistortionGeometry(3840,2160,2,1024);
    expect(desktop.pixelWidth).toBeLessThanOrEqual(1024);
    expect(desktop.pixelHeight).toBeLessThanOrEqual(1024);
    expect(Math.abs(desktop.pixelWidth/desktop.pixelHeight-3840/2160)).toBeLessThan(.002);
  });
  it("starts from the actual clock center, not the viewport midpoint",()=>{
    const src=newYearDistortionSource(280,370,390,844,1.2);
    expect((src.x+src.w/2)*1.2).toBeCloseTo(280);
    expect((src.y+src.h/2)*1.2).toBeCloseTo(370);
  });
});
