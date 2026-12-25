import {describe,expect,it,vi} from "vitest";
import {previewStepMotion} from "./preview-step-motion";

describe("Catalogue preview stepping",()=>{
 it("separates artwork, headline, description, and bento; never animates the shell",async()=>{
  const records=new Map<string,KeyframeAnimationOptions[]>();
  const cancel=vi.fn();
  const animateShell=vi.fn();
  const root={
   animate:animateShell,
   querySelectorAll(selector:string){
    return Array.from({length:selector===".rf-preview-tile"?3:1},()=>({animate(_keyframes:Keyframe[],opts:KeyframeAnimationOptions){
     records.set(selector,[...(records.get(selector)??[]),opts]);
     return {finished:Promise.resolve(),cancel};
    }}));
   }
  } as unknown as HTMLElement;
  const motion=previewStepMotion(root,"enter");
  await motion.finished;
  expect(animateShell).not.toHaveBeenCalled();
  expect(records.get("[data-preview-art]")?.[0].delay).toBe(0);
  expect(records.get("[data-preview-word]")?.[0].delay).toBeLessThan(records.get(".rf-preview-tile")?.[0].delay??0);
  expect(records.get(".rf-preview-tile")?.map(x=>x.delay)).toEqual([195,230,265]);
  motion.cancel();
  expect(cancel).toHaveBeenCalledTimes(9);
 });
});
