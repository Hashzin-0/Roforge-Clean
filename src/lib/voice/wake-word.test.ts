import {describe,expect,it} from "vitest";
import {appendWakeTranscript,matchesWakeWord,localVoiceIntent} from "./wake-word";
describe("Gui wake word",()=>{
 it.each(["Gui","Gui!","Opa Gui","Olá Gui","hey Gui","Hey Gui, abra o editor","E aí, Gui!","eai gui","Olá, Gui","bom dia Gui","Oi Gui, tudo bem?","fala Gui"] )("recognizes %s",text=>{
  expect(matchesWakeWord(text,true)).toBe(true);
 });
 it.each(["oi Luis","hey guia","o guia chegou","oi meu amigo Gui","tchau Gui","hey guilherme"] )("ignores %s",text=>{
  expect(matchesWakeWord(text,true)).toBe(false);
 });
 it("waits for the end of a streamed name",()=>{
  expect(matchesWakeWord("hey Gui")).toBe(false);
  expect(matchesWakeWord("hey Gui",true)).toBe(true);
  expect(matchesWakeWord("hey Gui,")).toBe(true);
 });
});

describe("Gui streaming transcription",()=>{
 it("recognizes a greeting split at a word boundary",()=>{
  const text=appendWakeTranscript(appendWakeTranscript("","hey"),"Gui");
  expect(matchesWakeWord(text,true)).toBe(true);
 });
 it("recognizes a name split across fragments",()=>{
  const text=appendWakeTranscript(appendWakeTranscript("hey G","u"),"i!");
  expect(matchesWakeWord(text)).toBe(true);
 });
 it("handles cumulative and repeated updates",()=>{
  expect(appendWakeTranscript("Olá G","Olá Gui!")).toBe("Olá Gui!");
  expect(appendWakeTranscript("Olá Gui!","Gui!")).toBe("Olá Gui!");
 });
 it("does not activate for a longer name",()=>{
  expect(matchesWakeWord(appendWakeTranscript("hey Gui","lherme"),true)).toBe(false);
 });
});

describe("local voice routing",()=>{
 it("routes explicit calls without an external classifier",()=>{
  expect(localVoiceIntent("Gui, abra o catálogo",false)).toBe("addressed");
  expect(localVoiceIntent("Tchau Gui",true)).toBe("farewell");
  expect(localVoiceIntent("Tchau amor",true)).toBe("ambient");
  expect(localVoiceIntent("conversa ambiente",false)).toBeNull();
  expect(localVoiceIntent("abra o editor",true)).toBe("addressed");
  expect(localVoiceIntent("sim",true,true)).toBe("confirm");
  expect(localVoiceIntent("oi Pedro",true)).toBe("ambient");
 });
});
