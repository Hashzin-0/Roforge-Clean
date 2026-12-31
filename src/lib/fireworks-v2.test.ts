import {describe,expect,it} from "vitest";
import {getV2Firework,v2BurstState,paintV2Firework,V2_FIREWORK_COUNT} from "./fireworks-v2";
describe("approved Blender V2 fireworks",()=>{
  it("retains all 100 unique combinations and exact explosion/ascent particle counts",()=>{
    const burstCounts=[160,170,200,38,100,150,125,130,375,145];
    const ascentCounts=[65,80,105,190,55,100,145,210,105,200];
    const branchCounts=[1,1,2,5,0,1,3,1,1,4];
    const combinations=new Set<string>();
    for(let id=0;id<V2_FIREWORK_COUNT;id++){
      const x=getV2Firework(id),f=id%10,p=Math.floor(id/10);
      combinations.add(x.family+"/"+x.profile);
      expect(x.burst.filter(q=>q.kind==="star")).toHaveLength(burstCounts[f]);
      expect(x.burst.filter(q=>q.kind==="tube")).toHaveLength(f===0?0:f===8?75:burstCounts[f]);
      expect(x.ascent.filter(q=>q.kind==="star")).toHaveLength(ascentCounts[p]);
      expect(x.ascent.filter(q=>q.kind==="tube")).toHaveLength(branchCounts[p]);
      expect(x.ascent.every(q=>q.points.every(p=>p.every(Number.isFinite)))).toBe(true);
      expect(x.burst.every(q=>q.points.every(p=>p.every(Number.isFinite)))).toBe(true);
    }
    expect(combinations.size).toBe(100);
  });
  it("preserves planar ring and double ring, with deterministic cache",()=>{
    const ring=getV2Firework(4),dbl=getV2Firework(5);
    expect(getV2Firework(4)).toBe(ring);
    expect(ring.burst.every(p=>p.points.every(q=>q[1]===0))).toBe(true);
    const radii=dbl.burst.filter(p=>p.kind==="star").map(p=>Math.hypot(p.points[0][0],p.points[0][2]+.18));
    expect(Math.min(...radii)).toBeLessThan(1.2);
    expect(Math.max(...radii)).toBeGreaterThan(1.8);
    expect(()=>getV2Firework(100)).toThrow(RangeError);
  });
  it("starts at launch, reaches authored extent, then falls and fades without imploding",()=>{
    expect(v2BurstState(0).scale).toBeCloseTo(.0001);
    expect(v2BurstState(17/55).scale).toBeCloseTo(1);
    expect(v2BurstState(41/55).fall).toBeCloseTo(.6,1);
    expect(v2BurstState(1).alpha).toBe(0);
    expect(v2BurstState(1).scale).toBeGreaterThan(v2BurstState(41/55).scale);
  });
  it("integrates outward momentum and gravity for the entire visible life",()=>{
    let previous=v2BurstState(0),lastVelocity=Infinity;
    for(let i=1;i<=1000;i++){
      const now=v2BurstState(i/1000),velocity=now.scale-previous.scale;
      expect(velocity).toBeGreaterThan(0);
      expect(velocity).toBeLessThanOrEqual(lastVelocity+1e-12);
      expect(now.fall).toBeGreaterThan(previous.fall);
      expect(now.alpha).toBeLessThanOrEqual(previous.alpha);
      previous=now;lastVelocity=velocity;
    }
  });
  it("keeps every family's projected sparks moving outward in the falling frame",()=>{
    for(let id=0;id<V2_FIREWORK_COUNT;id++){
      const model=getV2Firework(id);
      for(const p of model.burst)for(const q of p.points){
        const angle=.73,px=q[0]*Math.cos(angle)+q[1]*Math.sin(angle);
        const distances=[.15,.31,.55,.75,.95].map(t=>{
          const state=v2BurstState(t);
          const x=px*state.scale,y=-q[2]*state.scale+state.fall;
          return Math.hypot(x,y-state.fall);
        });
        for(let i=1;i<distances.length;i++)expect(distances[i]).toBeGreaterThanOrEqual(distances[i-1]-1e-10);
      }
    }
  });
  it("draws multiple shapes in both phases and stops at end",()=>{
    let stars=0,tubes=0;const ctx={save(){},restore(){},beginPath(){},arc(){stars++;},fill(){},stroke(){},moveTo(){},lineTo(){},quadraticCurveTo(){tubes++;}} as unknown as CanvasRenderingContext2D;
    const o={x:100,y:100,fromX:100,fromY:600,radius:120,ascent:.5,burst:-1};
    paintV2Firework(ctx,getV2Firework(55),o);
    expect(stars).toBeGreaterThan(0);expect(tubes).toBe(0);
    paintV2Firework(ctx,getV2Firework(55),{...o,ascent:1,burst:.3});
    expect(tubes).toBe(150);
    stars=tubes=0;
    paintV2Firework(ctx,getV2Firework(55),{...o,ascent:1,burst:1});
    expect(stars+tubes).toBe(0);
  });
});

import {fireworkLoopPoint,FIREWORK_TAIL_COUNT,v2FireworkProfiles} from "./fireworks-v2";
describe("closed loop ascent trajectories",()=>{
  it("adds two profiles without altering the 100 Blender V2 combinations",()=>{
    expect(FIREWORK_TAIL_COUNT).toBe(12);
    expect(v2FireworkProfiles.slice(-2)).toEqual(["Um looping","Dois loopings"]);
    expect(V2_FIREWORK_COUNT).toBe(100);
  });
  for(const count of [1,2] as const)it(`has exactly ${count} closed loops, each with a descending portion and continuous motion`,()=>{
    const pts=Array.from({length:10001},(_,i)=>fireworkLoopPoint(i/10000,count));
    expect(pts[0]).toEqual({along:0,lateral:0});
    expect(pts[pts.length-1].along).toBeCloseTo(1,12);
    expect(pts[pts.length-1].lateral).toBe(0);
    let runs=0,descending=false;
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],down=b.along<a.along;
      if(down&&!descending)runs++;
      descending=down;
      expect(Math.hypot(b.along-a.along,b.lateral-a.lateral)).toBeLessThan(.0003);
      expect(b.along).toBeGreaterThanOrEqual(0);
      expect(b.along).toBeLessThanOrEqual(1);
    }
    expect(runs).toBe(count);
    const radius=count===1?.155:.103,circ=2*Math.PI*radius,total=1+count*circ;
    const anchors=count===1?[.46]:[.28,.68];
    for(let i=0;i<anchors.length;i++){
      const start=(anchors[i]+i*circ)/total,end=(anchors[i]+(i+1)*circ)/total;
      expect(fireworkLoopPoint(start,count).along).toBeCloseTo(anchors[i],10);
      expect(fireworkLoopPoint(end,count).along).toBeCloseTo(anchors[i],10);
      expect(fireworkLoopPoint(end,count).lateral).toBeCloseTo(0,10);
    }
  });
});
