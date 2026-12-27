import { describe, expect, it } from "vitest";
import { fractureCells, paintNibRadius } from "./composition";
import { chooseBrushPreset, DEFAULT_BRUSH } from "./engine";

describe("materiais e gestos dos pincéis",()=>{
  it("mantém a grama para cima ao arrastar e orienta só a pelagem",()=>{
    expect(chooseBrushPreset(DEFAULT_BRUSH,"grass").followStroke).toBe(false);
    expect(chooseBrushPreset(DEFAULT_BRUSH,"fur").followStroke).toBe(true);
    expect(chooseBrushPreset(DEFAULT_BRUSH,"cloud").sizeJitter).toBeGreaterThan(0);
    expect(chooseBrushPreset(DEFAULT_BRUSH,"feather").sizeJitter).toBe(0);
  });
  it("dá ao marcador espessuras diferentes conforme a direção",()=>{
    expect(paintNibRadius("marker",0,Math.cos(-.63),Math.sin(-.63))).toBeCloseTo(2.18);
    expect(paintNibRadius("marker",0,-Math.sin(-.63),Math.cos(-.63))).toBeCloseTo(1);
    expect(paintNibRadius("round",0,.6,.8)).toBeCloseTo(1);
  });
  it("cobre a região com células de fratura contíguas, limitadas e não repetidas",()=>{
    for(const [w,h] of [[117,43],[300,400],[4900,50],[30,5500]]){
      const cells=fractureCells(w,h,11,3);
      expect(cells.length).toBeLessThan(500);
      expect(cells.every(c=>c.every(p=>p.x>=-1e-8&&p.x<=w+1e-8&&p.y>=-1e-8&&p.y<=h+1e-8))).toBe(true);
      const coverage=cells.reduce((sum,poly)=>sum+poly.reduce((area,p,i)=>{
        const next=poly[(i+1)%poly.length];return area+(p.x*next.y-p.y*next.x)/2;
      },0),0);
      expect(coverage).toBeCloseTo(w*h,6);
      expect(fractureCells(w,h,11,4)).not.toEqual(cells);
    }
  });
});
