import {describe,it,expect} from "vitest";
import {Availability,availabilityLabel,isDownloadEnabled,enginePreview} from "./resource-lifecycle";
describe("availability and upcoming engines",()=>{
 it("supports three states and exactly one released state",()=>{
  expect(Availability.options).toEqual(["available","development","soon"]);
  expect(Availability.safeParse("deployed").success).toBe(false);
  expect(isDownloadEnabled("available")).toBe(true);
  expect(isDownloadEnabled("development")).toBe(false);
  expect(isDownloadEnabled("soon")).toBe(false);
 });
 it("names the two preview engines without claiming live functionality",()=>{
  expect(enginePreview("editor-jogo")?.availability).toBe("development");
  expect(enginePreview("editor-jogo")?.description).toMatch(/jogo Roblox/);
  expect(enginePreview("geracao-3d")?.availability).toBe("soon");
  expect(enginePreview("not-an-engine")).toBeNull();
  expect(availabilityLabel("development")).toBe("Em desenvolvimento");
  expect(availabilityLabel("soon")).toBe("Em breve");
 });
});
