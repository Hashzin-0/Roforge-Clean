import {describe, expect, it} from "vitest";
import {createCatRuntime} from "./runtime";
import {cursorPets, readVisualPreferences, saveVisualPreferences, defaultPreferences} from "../visual-preferences";
import {afterEach, vi} from "vitest";

describe("cursor pet runtime", () => {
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
