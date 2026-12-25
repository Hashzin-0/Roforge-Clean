import {describe,expect,it} from "vitest";
import {AVATAR_INNER_PATH,AVATAR_OUTLINE,AVATAR_PATH,CORD_TILE_BOX,CORD_TILE_OUTLINE} from "./header-avatar-geometry";

function inside(x:number,y:number) {
 let visible=false;
 for(let i=0,j=AVATAR_OUTLINE.length-1;i<AVATAR_OUTLINE.length;j=i++){
  const [a,b]=AVATAR_OUTLINE[i],[c,d]=AVATAR_OUTLINE[j];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)visible=!visible;
 }
 return visible;
}

describe("Goduix header geometry",()=>{
 it("preserves the exported crop, diagonal bite, and independent double stroke",()=>{
  expect(AVATAR_PATH).toContain("L100 67.25L82.51 67.25L67 82.64");
  expect(AVATAR_INNER_PATH).not.toEqual(AVATAR_PATH);
  expect(AVATAR_PATH).toMatch(/Z$/);
  expect(AVATAR_INNER_PATH).not.toMatch(/NaN|Infinity/);
  expect(inside(50,50)).toBe(true);
  expect(inside(84,86)).toBe(false);
 });
 it("scales the second shape from the source coordinates without growing the caller's avatar",()=>{
  expect(CORD_TILE_OUTLINE).toContain("H0V45Z");
  expect(CORD_TILE_BOX.x+CORD_TILE_BOX.width).toEqual(100);
  expect(CORD_TILE_BOX.y+CORD_TILE_BOX.height).toBeCloseTo(100);
  for(const size of [38,44]){
   expect(CORD_TILE_BOX.width*size/100).toBeLessThan(14);
   expect(inside(CORD_TILE_BOX.x+CORD_TILE_BOX.width/2,CORD_TILE_BOX.y+CORD_TILE_BOX.height/2)).toBe(false);
  }
 });
});
