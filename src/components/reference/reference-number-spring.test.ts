import {describe,expect,it,vi} from "vitest";
import {metricIonClock,metricSlotStep,METRIC_PULSE_TAIL_MS,startMetricNameSpring} from "./reference-number-spring";

describe("overlapping home counter waves",()=>{
 it("starts a separate additive spring on each stable glyph, preserving every in-flight pulse",()=>{
  const animate=vi.fn(()=>({cancel:vi.fn()}));
  const letters=Array.from({length:4},()=>({animate})) as unknown as NodeListOf<HTMLElement>;
  const left=startMetricNameSpring(letters,"left",900);
  const right=startMetricNameSpring(letters,"right",900);
  expect(animate.mock.calls.map(call=>(call as unknown as [Keyframe[],KeyframeAnimationOptions])[1].delay)).toEqual([0,43,86,129,129,86,43,0]);
  expect(left).toHaveLength(4);
  expect(right).toHaveLength(4);
  expect(left[0]).not.toBe(right[0]);
  for(const wave of [...left,...right]) expect(wave.cancel).not.toHaveBeenCalled();
  expect(animate.mock.calls).toEqual(Array.from({length:8},()=>[
   expect.any(Array),expect.objectContaining({duration:640,composite:"accumulate",easing:"cubic-bezier(.2,.7,.3,1)"}),
  ]));
 });
 it("keeps the original digit-stagger when a sign or another digit appears mid-wave",()=>{
  expect([0,1,2].map(slot=>metricSlotStep(2,slot,"left"))).toEqual([1,0,0]);
  expect([0,1,2,3].map(slot=>metricSlotStep(4,slot,"center"))).toEqual([1,0,0,1]);
  expect(metricIonClock(100,310)).toBe(210);
  expect(METRIC_PULSE_TAIL_MS).toBe(2190);
 });
});
