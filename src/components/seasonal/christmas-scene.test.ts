import { describe, expect, it } from "vitest";
import { depositSnow, gatherSnow } from "./christmas-scene";
import {detachSnowSegments} from "./snow-surface-engine";

describe("acumulação e coleta de neve",()=>{
  it("distribui deposição apenas em pixels vizinhos e mantém o limite de espessura",()=>{
    const snow=new Float32Array(17);
    for(let i=0;i<200;i++)depositSnow(snow,8,1.3,5);
    expect(snow[8]).toBe(5);
    expect(snow[0]).toBe(0);expect(snow[11]).toBe(0);
    expect(Math.max(...snow)).toBeLessThanOrEqual(5);
  });
  it("não deposita neve no vazio entre glifos",()=>{
    const snow=new Float32Array(5),tops=new Float32Array([10,10,NaN,NaN,11]);
    depositSnow(snow,1,4,5,tops);
    expect(snow[0]).toBeGreaterThan(0);expect(snow[1]).toBeGreaterThan(0);
    expect(snow[2]).toBe(0);expect(snow[3]).toBe(0);expect(snow[4]).toBe(0);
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

describe("desprendimento do próprio relevo de neve",()=>{
 it("transfere altura, posição e perfil da camada superior sem inventar massa",()=>{
  const tops=new Float32Array([10,12,NaN,15,16]),heights=new Float32Array([3,4,0,2,4]);
  const parts=detachSnowSegments(tops,heights,.5,10);
  expect(parts.map(p=>p.start)).toEqual([0,3]);
  expect([...parts[0].tops]).toEqual([8.5,10]);
  expect([...parts[0].heights]).toEqual([1.5,2]);
  expect([...heights]).toEqual([1.5,2,0,1,2]);
  expect(parts.reduce((m,p)=>m+p.heights.reduce((a,b)=>a+b,0),0)).toBe(6.5);
 });
 it("mantém neve aderida quando a capacidade de fragmentos está ocupada",()=>{
  const tops=new Float32Array([10,NaN,10]),heights=new Float32Array([3,0,4]);
  expect(detachSnowSegments(tops,heights,1,1)).toHaveLength(1);
  expect([...heights]).toEqual([0,0,4]);
 });
});
