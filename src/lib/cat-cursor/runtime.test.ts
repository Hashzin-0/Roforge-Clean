import {describe, expect, it} from "vitest";
import {createCatRuntime} from "./runtime";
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
