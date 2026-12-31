import {describe,it,expect} from "vitest";
import {clockAngles,countdownParts,localNewYear,skyClockLayout,isBackgroundTap,previewNewYearWindow,newYearFrameDeadline,NEW_YEAR_FRAME_PERIOD} from "./new-year-scene";

describe("new-year clock",()=>{
  it("targets the next local calendar new year (not UTC)",()=>{
    const now=new Date(2027,11,31,22,40,32),target=localNewYear(now);
    expect([target.getFullYear(),target.getMonth(),target.getDate(),target.getHours()]).toEqual([2028,0,1,0]);
  });
  it("keeps the celebration active on January 1 after remount",()=>{
    const now=new Date(2028,0,1,12,30),target=localNewYear(now);
    expect(target.getTime()).toBe(new Date(2028,0,1).getTime());
    expect(countdownParts(now.getTime(),target.getTime()).remaining).toBe(0);
  });
  it("counts down with no negative values or early zero",()=>{
    expect(countdownParts(0,90061001)).toEqual({remaining:90061001,days:1,hours:1,minutes:1,seconds:2});
    expect(countdownParts(90061000,90061001).seconds).toBe(1);
    expect(countdownParts(90061002,90061001)).toEqual({remaining:0,days:0,hours:0,minutes:0,seconds:0});
  });
  it("keeps seconds, minute and hour hands moving continuously through wrap",()=>{
    const anchor=new Date(2027,11,31,23,59,59,0),a=clockAngles(anchor,anchor.getTime()),b=clockAngles(anchor,anchor.getTime()+2000);
    expect(b.second-a.second).toBeCloseTo(12);
    expect(b.minute-a.minute).toBeCloseTo(.2);
    expect(b.hour-a.hour).toBeCloseTo(1/60);
  });
  it("isolates admin preview time and ends after the staged midnight ceremony",()=>{
    const now=new Date(2027,5,11,15,32,10).getTime(),p=previewNewYearWindow(now);
    expect(p.targetMs).toBe(new Date(2028,0,1).getTime());
    expect(p.realTargetMs-now).toBe(12000);
    expect(countdownParts(now+p.offset,p.targetMs).seconds).toBe(12);
    expect(countdownParts(p.realTargetMs+p.offset,p.targetMs).remaining).toBe(0);
    expect(p.realEndMs-p.realTargetMs).toBe(28000);
  });
});
describe("environmental clock and passive interactions",()=>{
  it("anchors a large celestial instrument in mobile sky, not a dock",()=>{
    const sky=skyClockLayout(390,844,true);
    expect(sky.cx).toBe(195);
    expect(sky.radius).toBeGreaterThan(170);
    expect(sky.cy).toBeGreaterThan(300);
    expect(skyClockLayout(390,844,true)).toEqual(sky);
  });
  it("adapts the same environmental instrument to desktop",()=>{
    const sky=skyClockLayout(1440,900,true);
    expect(sky.cx).toBeGreaterThan(900);
    expect(sky.radius).toBeGreaterThan(300);
    expect(sky.radius).toBeLessThan(420);
  });
  it("recognizes background taps but not a mobile scroll, drag or long hold",()=>{
    const start={x:100,y:300,at:10,travel:2};
    expect(isBackgroundTap(start,{x:103,y:301,at:110})).toBe(true);
    expect(isBackgroundTap({...start,travel:45},{x:100,y:301,at:110})).toBe(false);
    expect(isBackgroundTap(start,{x:103,y:350,at:110})).toBe(false);
    expect(isBackgroundTap(start,{x:103,y:301,at:800})).toBe(false);
  });
});


describe("new-year frame cadence",()=>{
  const sample=(hz:number,jitter=0)=>{
    let deadline:number|null=null;
    const frames:number[]=[];
    for(let i=0;i<hz*10;i++){
      const timestamp=i*1000/hz+(i===0?0:jitter*Math.sin(i*1.731));
      const next=newYearFrameDeadline(timestamp,deadline);deadline=next.deadline;
      if(next.draw)frames.push(timestamp);
    }
    return frames;
  };
  for(const hz of [60,90,120]){
    it(`keeps a 30Hz phase on a ${hz}Hz display without losing every third vsync`,()=>{
      const frames=sample(hz);
      expect(frames).toHaveLength(300);
      for(let i=1;i<frames.length;i++)expect(frames[i]-frames[i-1]).toBeCloseTo(NEW_YEAR_FRAME_PERIOD,7);
    });
  }
  it("recovers the phase when vsync timestamps have realistic fractional jitter",()=>{
    for(const hz of [60,90,120]){
      const frames=sample(hz,1.1);
      expect(frames.length).toBeGreaterThanOrEqual(299);
      expect(frames.length).toBeLessThanOrEqual(301);
      expect(Math.max(...frames.slice(1).map((t,i)=>t-frames[i]))).toBeLessThan(NEW_YEAR_FRAME_PERIOD+3);
    }
  });
  it("resumes a long pause once and does not replay skipped frames",()=>{
    const a=newYearFrameDeadline(0,null);
    expect(a.draw).toBe(true);
    expect(newYearFrameDeadline(16.667,a.deadline).draw).toBe(false);
    const resume=newYearFrameDeadline(5000,a.deadline);
    expect(resume.draw).toBe(true);
    expect(resume.deadline).toBeCloseTo(5000+NEW_YEAR_FRAME_PERIOD);
    expect(newYearFrameDeadline(5016.667,resume.deadline).draw).toBe(false);
    expect(newYearFrameDeadline(5033.333,resume.deadline).draw).toBe(true);
  });
});
