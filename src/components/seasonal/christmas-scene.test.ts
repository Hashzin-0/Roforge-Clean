import { describe, expect, it } from "vitest";
import { depositSnow, gatherSnow } from "./christmas-scene";

describe("acumulação e coleta de neve",()=>{
  it("distribui deposição apenas em pixels vizinhos e mantém o limite de espessura",()=>{
    const snow=new Float32Array(17);
    for(let i=0;i<200;i++)depositSnow(snow,8,1.3,5);
    expect(snow[8]).toBe(5);
    expect(snow[0]).toBe(0);expect(snow[11]).toBe(0);
    expect(Math.max(...snow)).toBeLessThanOrEqual(5);
  });
  it("remove massa local da altura existente e a conserva no boneco",()=>{
    const snow=new Float32Array(27).fill(5);
    const before=snow.reduce((a,b)=>a+b,0);
    const amount=gatherSnow(snow,13,4);
    const after=snow.reduce((a,b)=>a+b,0);
    expect(amount).toBeGreaterThan(0);
    expect(before-after).toBeCloseTo(amount,4);
    expect(snow[0]).toBe(5);expect(snow[13]).toBeCloseTo(.12);
    expect(Math.min(...snow)).toBeGreaterThan(0);
  });
  it("tolera queda nas bordas e não produz alturas negativas",()=>{
    const snow=new Float32Array(4);
    depositSnow(snow,0,1,2);depositSnow(snow,3,1,2);
    for(let i=0;i<100;i++)gatherSnow(snow,0,3);
    expect([...snow].every(v=>v>=0&&v<=2)).toBe(true);
  });
});
