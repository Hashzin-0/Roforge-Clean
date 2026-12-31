import {describe,expect,it} from "vitest";
import {bannerHash,bannerParticleAt,coverRect,makeBannerParticles,smoothBannerProgress} from "./banner-particles";

describe("profile banner particles",()=>{
 it("uses centered cover cropping in both orientations",()=>{
  expect(coverRect(400,400,800,200)).toEqual({x:0,y:-300,width:800,height:800});
  expect(coverRect(800,200,400,200)).toEqual({x:-200,y:0,width:800,height:200});
 });
 it("samples actual color and skips transparent pixels",()=>{
  const particles=makeBannerParticles(new Uint8ClampedArray([230,12,45,255,0,0,0,0]),2,1,100,50);
  expect(particles).toHaveLength(1);
  expect(particles[0].color).toBe("rgba(230,12,45,1)");
  expect(bannerParticleAt(particles[0],1)).toMatchObject({x:25,y:25,alpha:1});
  expect(bannerParticleAt(particles[0],0).alpha).toBe(0);
 });
 it("keeps delays deterministic and easing bounded",()=>{
  expect(bannerHash(7)).toBe(bannerHash(7));
  expect(smoothBannerProgress(-1)).toBe(0);
  expect(smoothBannerProgress(2)).toBe(1);
  expect(smoothBannerProgress(.5)).toBe(.5);
 });
});
