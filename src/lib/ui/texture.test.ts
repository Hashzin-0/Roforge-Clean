import { describe, expect, it } from "vitest";
import { DEFAULT_TEXTURE, TEXTURE_KINDS, TextureConfigSchema, generateTexture, textureNoise, texturePreset, textureSample } from "./texture";

describe("Texture",()=>{
  it("valida configurações e oferece todos os materiais",()=>{
    for(const kind of TEXTURE_KINDS) {
      const config={...DEFAULT_TEXTURE,...texturePreset(kind)};
      expect(TextureConfigSchema.safeParse(config).success).toBe(true);
      const first=textureSample(config,.17,.43),wrapped=textureSample(config,1.17,1.43);
      expect(first.height).toBeCloseTo(wrapped.height,10);
      expect(first.tone).toBeCloseTo(wrapped.tone,10);
    }
    expect(TextureConfigSchema.safeParse({...DEFAULT_TEXTURE,size:9000}).success).toBe(false);
  });
  it("repete ruído e padrões com a mesma semente",()=>{
    expect(textureNoise(.4,1.2,4,4,42)).toBeCloseTo(textureNoise(4.4,5.2,4,4,42));
    const config={...DEFAULT_TEXTURE,size:128};
    const first=generateTexture(config),second=generateTexture(config);
    expect(first.color).toEqual(second.color);
    expect(generateTexture({...config,seed:43}).color).not.toEqual(first.color);
    expect(first.normal.length).toBe(128*128*4);
  });
  it("gera normais planas sem relevo e espelha imagens importadas",()=>{
    const config={...DEFAULT_TEXTURE,size:128,source:"image" as const,relief:0};
    const source={width:2,height:1,data:new Uint8ClampedArray([255,0,0,255,0,255,0,255])};
    const maps=generateTexture(config,source);
    expect(Array.from(maps.color.slice(0,4))).toEqual([255,0,0,255]);
    expect(Array.from(maps.color.slice(64*4,64*4+4))).toEqual([0,255,0,255]);
    expect(Array.from(maps.color.slice(127*4,127*4+4))).toEqual([255,0,0,255]);
    expect(Array.from(maps.normal.slice(0,4))).toEqual([128,128,255,255]);
  });
});
