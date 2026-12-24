import {describe,it,expect} from "vitest";
import {validShowcaseMedia} from "./community-showcase-api";
describe("showcase media signature",()=>{
 it("rejects spoofed HTML media and empty inputs",()=>{
  expect(validShowcaseMedia({mediaType:"image/png",content:Buffer.from("<script>unsafe</script>").toString("base64")})).toBe(false);
  expect(validShowcaseMedia({mediaType:"video/mp4",content:""})).toBe(false);
 });
 it("recognizes structurally plausible PNG signature (not proof of benign content)",()=>{
  const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),Buffer.alloc(16)]);
  expect(validShowcaseMedia({mediaType:"image/png",content:png.toString("base64")})).toBe(true);
 });
});
