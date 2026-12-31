import {describe,expect,it} from "vitest";
import {fireworkVisibility} from "./firework-canvas-visibility";
import {getV2Firework,paintV2Firework} from "./fireworks-v2";

function context(transform={a:2,b:0,c:0,d:2,e:0,f:0}){
 return {canvas:{width:780,height:1688},filter:"none",shadowBlur:0,shadowOffsetX:0,shadowOffsetY:0,
  getTransform:()=>transform} as unknown as CanvasRenderingContext2D;
}
describe("conservative firework clipping",()=>{
 it("includes DPR, canvas origin, full sprite radius and antialias edge",()=>{
  const visible=fireworkVisibility(context());
  expect(visible(399,200,399,200,10)).toBe(true);
  expect(visible(402,200,402,200,10)).toBe(false);
  expect(visible(-11,0,-11,0,10)).toBe(true);
  expect(visible(-12,0,-12,0,10)).toBe(false);
  const translated=fireworkVisibility(context({a:2,b:0,c:0,d:2,e:-200,f:0}));
  expect(translated(90,10,90,10)).toBe(false);
  expect(translated(100,10,100,10)).toBe(true);
 });
 it("does not cull when effects can contribute nonlocal pixels",()=>{
  const transformed=fireworkVisibility(context({a:2,b:1,c:0,d:2,e:0,f:0}));
  expect(transformed(-999,0,-999,0)).toBe(true);
  const filtered=context();filtered.filter="blur(10px)";
  expect(fireworkVisibility(filtered)(-999,0,-999,0)).toBe(true);
 });
 it("skips only non-renderable draw calls; model retains all geometry",()=>{
  let dots=0,strokes=0;
  const mock=Object.assign(context(),{save(){},restore(){},beginPath(){},arc(){dots++;},fill(){},stroke(){strokes++;},moveTo(){},lineTo(){},quadraticCurveTo(){}});
  const model=getV2Firework(8),options={x:195,y:422,fromX:195,fromY:422,radius:60,ascent:0,burst:.4};
  paintV2Firework(mock,model,options);
  expect(dots).toBe(375);expect(strokes).toBe(75);
  dots=strokes=0;paintV2Firework(mock,model,{...options,x:-1000,y:-1000});
  expect(dots+strokes).toBe(0);expect(model.burst).toHaveLength(450);
 });
});
