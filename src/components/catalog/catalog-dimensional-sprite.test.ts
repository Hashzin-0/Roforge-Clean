import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import sharp from "sharp";
import {describe,expect,it,vi,afterEach} from "vitest";
import {dimensionalCutReady,dimensionalSpriteFrame,dimensionalSpriteKeyframes,dimensionalSprites,warmDimensionalCut} from "./catalog-dimensional-sprite";

afterEach(()=>vi.unstubAllGlobals());

describe("fenda Blender V3",()=>{
 it.each(["tag","seal"] as const)("%s mantém 34 quadros na ordem e dentro do atlas",kind=>{
  const sprite=dimensionalSprites[kind],frames=dimensionalSpriteKeyframes(kind);
  expect(frames).toHaveLength(34);
  expect(frames[0].offset).toBe(0);
  expect(frames[33].offset).toBe(1);
  expect(frames.every(frame=>frame.easing==="steps(1, end)")).toBe(true);
  for(let i=0;i<sprite.frames;i++){
   const {x,y}=dimensionalSpriteFrame(kind,i);
   expect(x).toBe(1+i%sprite.columns*sprite.pitchX);
   expect(y).toBe(1+Math.floor(i/sprite.columns)*sprite.pitchY);
   expect(x+sprite.width).toBeLessThan(sprite.atlasWidth);
   expect(y+sprite.height).toBeLessThan(sprite.atlasHeight);
  }
 });
 it.each([
  ["tag","4b3d1a4e02c22110f553506b49c3d4f8f69df6c87e9a406aabf6241a14c3aa4c"],
  ["seal","2b7c6ed91d6e637d6a4622800d1ec733aa06be8c4fb46b5a5b87f4ed5c989f55"],
 ] as const)("%s conserva o atlas aprovado e extremos transparentes",async(kind,hash)=>{
  const s=dimensionalSprites[kind],file=await readFile("public"+s.url);
  expect(createHash("sha256").update(file).digest("hex")).toBe(hash);
  const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  expect([info.width,info.height,info.channels]).toEqual([s.atlasWidth,s.atlasHeight,4]);
  const alphaCount=(index:number)=>{
   const {x,y}=dimensionalSpriteFrame(kind,index);let n=0;
   for(let row=0;row<s.height;row++)for(let col=0;col<s.width;col++)n+=data[((y+row)*info.width+x+col)*4+3]>0?1:0;
   return n;
  };
  expect(alphaCount(0)).toBe(0);expect(alphaCount(33)).toBe(0);
  expect(alphaCount(15)).toBeGreaterThan(100);
 });
 it("não usa atlas ainda não decodificado nem duplica downloads",async()=>{
  let loaded:(()=>void)|undefined,decodeDone:(()=>void)|undefined;
  const decode=new Promise<void>(resolve=>{decodeDone=resolve;});
  const create=vi.fn(function(){
   return {set onload(fn:()=>void){loaded=fn;},onerror:undefined,decoding:"",src:"",naturalWidth:3150,decode:()=>decode};
  });
  vi.stubGlobal("Image",create);
  warmDimensionalCut("tag");warmDimensionalCut("tag");
  expect(create).toHaveBeenCalledTimes(1);
  expect(dimensionalCutReady("tag")).toBe(false);
  loaded?.();decodeDone?.();await decode;await Promise.resolve();
  expect(dimensionalCutReady("tag")).toBe(true);
 });
});
