import {describe,expect,it} from "vitest";
import {
 defaultVisualExperience,deferredVisualPolicy,parseVisualExperience,resolveVisualExperience,visualFeatures,withVisualMode,
 type VisualExperience,
} from "./visual-experience";

describe("preferência visual com política antes do download",()=>{
 it("adota Completo sem preferência, e não libera extras no servidor",()=>{
  expect(parseVisualExperience(null)).toBe(defaultVisualExperience);
  expect(Object.values(deferredVisualPolicy.gates).every(gate=>!gate)).toBe(true);
  const fresh=resolveVisualExperience(defaultVisualExperience,{motion:true});
  expect(fresh.cursorPet).toBe("black");
  for(const feature of visualFeatures)expect(fresh.gates[feature]).toBe(true);
 });
 it("Leve não ativa extras, Equilibrado mantém texto e profundidade sem canvas",()=>{
  const light=resolveVisualExperience({version:1,mode:"light",overrides:{}},{motion:true});
  const balanced=resolveVisualExperience({version:1,mode:"balanced",overrides:{}},{motion:true});
  expect(Object.values(light.gates).every(gate=>!gate)).toBe(true);
  expect(visualFeatures.filter(k=>balanced.gates[k])).toEqual(["textEffects","cardDepth"]);
 });
 it("honra o mascote explícito legado, mesmo desativado ou escolhido em Leve",()=>{
  const light:VisualExperience={version:1,mode:"light",overrides:{}};
  expect(resolveVisualExperience(light,{motion:true,cursorPet:"orange"}).cursorPet).toBe("orange");
  expect(resolveVisualExperience(defaultVisualExperience,{motion:true,cursorPet:"off"}).cursorPet).toBe("off");
  expect(resolveVisualExperience(light,{motion:true}).cursorPet).toBe("off");
 });
 it("resolve overrides individuais sem descaracterizar o modo base",()=>{
  const enabled:VisualExperience={version:1,mode:"light",overrides:{cursor:true,imageShaders:true}};
  const resolved=resolveVisualExperience(enabled,{motion:true,cursorPet:"off"});
  expect(resolved.preferences.mode).toBe("light");
  expect(resolved.cursorPet).toBe("black");expect(resolved.gates.imageShaders).toBe(true);
  expect(resolved.gates.cardFeedback).toBe(false);
  expect(resolveVisualExperience({version:1,mode:"full",overrides:{cursor:false}},{motion:true,cursorPet:"pug"}).cursorPet).toBe("off");
 });
 it("respeita tanto a animação desligada quanto o movimento reduzido, apesar de overrides",()=>{
  for(const legacy of [{motion:false},{motion:true,reducedMotion:true}]){
   const result=resolveVisualExperience({version:1,mode:"full",overrides:{cursor:true,imageShaders:true}},legacy);
   expect(result.cursorPet).toBe("off");
   expect(visualFeatures.filter(k=>k!=="vehicle3d"&&result.gates[k])).toEqual([]);
  }
 });
 it("ao trocar de modo ressuscita apenas o preset e os opt-outs",()=>{
  const before:VisualExperience={version:1,mode:"full",overrides:{cursor:true,imageShaders:true,cardFeedback:false}};
  const next=withVisualMode(before,"light");
  expect(next.overrides).toEqual({cardFeedback:false});
  expect(resolveVisualExperience(next,{motion:true,cursorPet:"orange",legacyOverridesPreset:false}).cursorPet).toBe("off");
  expect(resolveVisualExperience(withVisualMode(next,"full"),{motion:true,cursorPet:"orange",legacyOverridesPreset:false}).cursorPet).toBe("orange");
 });
 it("recusa versão/valores inválidos e filtra flags desconhecidas",()=>{
  expect(parseVisualExperience("{malformado")).toBe(defaultVisualExperience);
  expect(parseVisualExperience({version:2,mode:"light"})).toBe(defaultVisualExperience);
  expect(parseVisualExperience({version:1,mode:"off"})).toBe(defaultVisualExperience);
  expect(parseVisualExperience(JSON.stringify({version:1,mode:"balanced",overrides:{cursor:false,imageShaders:"on",unknown:true}})))
   .toEqual({version:1,mode:"balanced",overrides:{cursor:false}});
 });
});
