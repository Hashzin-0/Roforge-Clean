import {describe, expect, it} from "vitest";
import {createCatRuntime,type CatFrame} from "./runtime";
import {cursorPets, readVisualPreferences, saveVisualPreferences, defaultPreferences} from "../visual-preferences";
import {afterEach, vi} from "vitest";

describe("cursor pet runtime", () => {
 it("keeps the original paw clips and dizziness after seeding a scene position",()=>{
  const {CatRig,CatClips,CatController}=createCatRuntime();
  CatRig.coat="rabbit";CatClips.animal="rabbit";
  for(const [side,clip] of [["left","pawLeft"],["right","pawRight"],["both","pawBoth"]] as const){
   const pet=CatController.create({x:100,y:150,scale:.65,reducedMotion:false});
   pet.setBounds(390,830);pet.setBodyPosition(180,235);
   pet.press(side,181,210,1);
   const clips=new Set(Array.from({length:90},(_,i)=>pet.update(1/60,2+i*1000/60).state));
   expect(clips.has(clip),side+":"+[...clips].join(",")).toBe(true);
  }
  const pet=CatController.create({x:130,y:400,scale:.65,reducedMotion:false});
  pet.setBounds(390,830);
  const clips=new Set<string|undefined>();
  for(let i=0;i<16;i++){
   pet.pointerMove(i%2===0?110:265,405,50+i*45);
   clips.add(pet.update(.04,51+i*45).state);
  }
  expect(clips).toContain("spinFall");
 });
 it("stops the gait on arrival but still swats, sits, lies down, and wakes",()=>{
  const {CatRig,CatClips,CatController}=createCatRuntime();
  CatRig.coat="orange";CatClips.animal="cat";
  const pet=CatController.create({x:30,y:440,scale:.65,reducedMotion:false});
  pet.setBounds(390,780);
  let now=0;
  const tick=()=>pet.update(1/60,now+=1000/60);
  pet.pointerMove(352,215,0);
  const gait=new Set(Array.from({length:22},tick).map(frame=>frame.state));
  expect(gait.has("run")||gait.has("walk")).toBe(true);
  pet.settleBody(190,220);
  const arrived=tick();
  expect(arrived.state).toBe("idle");
  expect(arrived.x).toBeCloseTo(190,8);expect(arrived.y).toBeCloseTo(220,8);
  pet.press("left",212,206,now);
  expect(tick().state).toBe("pawLeft");
  expect(Array.from({length:60},tick).every(frame=>Math.abs(frame.x-190)<.01&&Math.abs(frame.y-220)<.01)).toBe(true);
  pet.trigger("sit");expect(tick().state).toBe("sit");
  pet.trigger("lieDown");expect(tick().state).toBe("lieDown");
  const rest=Array.from({length:140},tick);
  expect(rest.some(frame=>frame.state==="sleep")).toBe(true);
  expect(JSON.stringify(rest.at(-1)?.pose)).not.toBe(JSON.stringify(rest.at(-12)?.pose));
  pet.pointerMove(350,400,now+80);tick();
  const woke=Array.from({length:150},tick);
  expect(woke.some(frame=>frame.x>195)).toBe(true);
 });
 it("keeps hosted rest awake, preserves the seated phase and lies from the seat without a busy glyph",()=>{
  const {CatRig,CatClips,CatController}=createCatRuntime();
  CatRig.coat="orange";CatClips.animal="cat";
  const make=()=>{
   const c=CatController.create({x:180,y:500,scale:.65,reducedMotion:false,managedRest:true});
   c.setBounds(390,760);c.settleBody(180,500);
   return c;
  };
  const pet=make(), reference=make();
  const paint=(f:CatFrame)=>f.pose as CatFrame["pose"]&{
   pelvis:{y:number};head:{z:number;roll:number};spinner:{alpha:number};
  };
  let now=0;
  const step=(ms=1000/60)=>pet.update(ms/1000,now+=ms);
  const idle=step();
  reference.update(1/60,now);
  expect(idle.state).toBe("idle");
  const stand=paint(idle).pelvis.y;
  for(let i=0;i<100;i++){
   expect(step().state).toBe("idle");
   reference.update(1/60,now);
  }
  pet.setRestClip("sit");
  reference.setRestClip("sit");
  for(let i=0;i<290;i++){
   if(i%8===0)pet.setRestClip("sit");
   const current=step();
   expect(current.state).toBe("sit");
   expect(current.pose).toEqual(reference.update(1/60,now).pose);
  }
  const seated=paint(step()).pelvis.y;
  pet.setRestClip("loading");
  const awake=Array.from({length:78},()=>step());
  expect(awake.every(f=>f.state==="loading"&&paint(f).spinner.alpha===0)).toBe(true);
  expect(new Set(awake.map(f=>paint(f).head.roll)).size).toBeGreaterThan(5);
  pet.setRestClip("sit");
  const reseat=Array.from({length:40},()=>step());
  expect(reseat.every(f=>f.state==="sit"&&paint(f).pelvis.y<=seated+1)).toBe(true);
  pet.setRestClip("lieDown");
  const rest=Array.from({length:150},()=>step());
  expect(rest[0].state).toBe("lieDown");
  expect(rest.at(-1)?.state).toBe("sleep");
  expect(Math.max(...rest.map(f=>paint(f).pelvis.y))).toBeLessThan(stand-3);
  expect(rest.every(f=>Math.abs(f.x-180)<.01&&Math.abs(f.y-500)<.01)).toBe(true);
 });
 it("holds and renders the last frame of the complete native wake before permitting input",()=>{
  const {CatRig,CatClips,CatController}=createCatRuntime();
  CatRig.coat="orange";CatClips.animal="cat";
  const pet=CatController.create({x:180,y:500,scale:.65,reducedMotion:false,managedRest:true});
  pet.setBounds(390,760);pet.settleBody(180,500);
  let now=0;
  const tick=()=>pet.update(.02,now+=20);
  expect(tick().state).toBe("idle");
  pet.setRestClip("lieDown");
  expect(tick().state).toBe("lieDown");
  expect(Array.from({length:120},tick).at(-1)?.state).toBe("sleep");
  expect(pet.beginRestWake()).toBe(true);
  for(let i=0;i<139;i++){
   pet.settleBody(230,610);
   pet.press("right",254,129,now);
   pet.pointerMove(310,110,now);pet.scroll(0,200,now);pet.trigger("purr360");
   const frame=tick();
   expect(frame.state).toBe("wake");
   expect(frame.wakeComplete).toBe(false);
   expect(frame.x).toBeCloseTo(180,8);expect(frame.y).toBeCloseTo(500,8);
  }
  let completed=tick();
  if(!completed.wakeComplete)completed=tick();
  expect(completed.state).toBe("wake");
  expect(completed.wakeComplete).toBe(true);
  expect(tick().wakeComplete).toBe(true);
  pet.finishRestWake();
  pet.press("right",200,519,now);
  expect(tick().state).toBe("pawRight");
 });
 it.each(cursorPets.filter(pet => pet !== "off"))("animates %s with finite coordinates", pet => {
  const {CatRig, CatClips, CatController} = createCatRuntime();
  expect(CatRig.COATS[pet]).toBeDefined();
  CatRig.coat = pet;
  CatClips.animal = CatRig.COATS[pet].animal || "cat";
  const controller = CatController.create({x: 100, y: 100, scale: .65, reducedMotion: false});
  controller.setBounds(800, 600);
  controller.pointerMove(400, 300, 100);
  controller.press("left", 400, 300, 110);
  for (let i = 0; i < 120; i++) {
   const frame = controller.update(1 / 60, 120 + i * 1000 / 60);
   expect([frame.x, frame.y, frame.scale].every(Number.isFinite)).toBe(true);
   expect(frame.pose).toBeTruthy();
  }
  controller.pointerLeave();
 });
});

describe("cursor preference", () => {
 afterEach(() => vi.unstubAllGlobals());
 it("defaults to off and rejects unknown stored values", () => {
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", {getItem: () => '{"cursorPet":"unknown"}'});
  expect(readVisualPreferences().cursorPet).toBe("off");
 });
 it("persists the selected pet with other preferences", () => {
  const setItem = vi.fn();
  const dispatchEvent = vi.fn();
  vi.stubGlobal("window", {dispatchEvent});
  vi.stubGlobal("localStorage", {setItem});
  saveVisualPreferences({...defaultPreferences, cursorPet:"orange"});
  expect(JSON.parse(setItem.mock.calls[0][1])).toMatchObject({cursorPet:"orange", motion:true});
  expect(dispatchEvent).toHaveBeenCalledOnce();
 });
});
