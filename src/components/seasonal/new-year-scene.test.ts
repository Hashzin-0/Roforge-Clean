import {describe,it,expect} from "vitest";
import {clockAngles,countdownParts,localNewYear,chooseNewYearDock} from "./new-year-scene";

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
});

describe("new-year dock collision avoidance",()=>{
  it("keeps its previous location in a clear gap",()=>{
    const boxes=[{x:200,y:600,w:180,h:220,weight:110,radius:4}];
    expect(chooseNewYearDock(boxes,390,844,44,44,{x:320,y:65})).toEqual({x:320,y:65});
  });
  it("relocates away from an existing control instead of covering it",()=>{
    const control={x:300,y:740,w:90,h:104,weight:110,radius:4};
    const result=chooseNewYearDock([control],390,844,44,44,{x:338,y:792});
    expect(result.x+44<=control.x||result.y+44<=control.y||result.x>=control.x+control.w||result.y>=control.y+control.h).toBe(true);
  });
  it("bounds search on a dense mobile viewport",()=>{
    const boxes=Array.from({length:260},(_,i)=>({x:(i*53)%350,y:(i*37)%780,w:36,h:21,weight:i%3===0?110:2,radius:0}));
    const first=chooseNewYearDock(boxes,390,844,44,44,{x:338,y:792});
    expect(first.x>=8&&first.x+44<=382&&first.y>=8&&first.y+44<=836).toBe(true);
    expect(chooseNewYearDock(boxes,390,844,44,44,{x:338,y:792})).toEqual(first);
  });
});
