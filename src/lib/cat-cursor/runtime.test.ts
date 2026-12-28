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
