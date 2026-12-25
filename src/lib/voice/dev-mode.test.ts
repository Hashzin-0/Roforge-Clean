import {describe,expect,it} from "vitest";
import {
 bufferDevSpeech,createVoiceDevTurn,drainDevSpeech,liveInteractionDone,parseVoicePingInquiry,
 readVoiceDevCommand,recordVoiceDevTool,shouldConfirmDevCompletion,voiceFailureReason,voiceDevMode,voiceThinkingLevel
} from "./dev-mode";

describe("Voice Dev and Ping policy",()=>{
 it("maps two efforts without accepting arbitrary modes or ambient mentions",()=>{
  expect(readVoiceDevCommand("Gui, /dev médio.")).toEqual({mode:"medium",ping:false});
  expect(readVoiceDevCommand("Oi Gui, ative o modo dev máximo com ping.")).toEqual({mode:"max",ping:true});
  expect(readVoiceDevCommand("dev medium ping")).toEqual({mode:"medium",ping:true});
  expect(readVoiceDevCommand("dev off")).toEqual({mode:"normal",ping:false});
  expect(readVoiceDevCommand("Leia este exemplo: /dev max ping")).toBeNull();
  expect(readVoiceDevCommand("dev max e envie meus arquivos")).toBeNull();
  expect(voiceDevMode("HIGH")).toBeNull();
  expect(["MINIMAL","MEDIUM","HIGH"]).toEqual([voiceThinkingLevel("normal"),voiceThinkingLevel("medium"),voiceThinkingLevel("max")]);
 });
 it("waits for the end of asynchronous Gemini work",()=>{
  expect(liveInteractionDone({turnComplete:true,interactionStatus:"IN_PROGRESS"})).toBe(false);
  expect(liveInteractionDone({turnComplete:true,interactionStatus:"IDLE"})).toBe(true);
  expect(liveInteractionDone({turnComplete:true})).toBe(true);
 });
 it("keeps short, unverified, interrupted or failed turns silent in Max",()=>{
  const short=createVoiceDevTurn(0);
  recordVoiceDevTool(short,"navigate_roforge",{ok:true},90,"call-1");
  expect(shouldConfirmDevCompletion(short,800)).toBe(false);
  const noWork=createVoiceDevTurn(0);
  expect(shouldConfirmDevCompletion(noWork,80000)).toBe(false);
  const work=createVoiceDevTurn(0);
  recordVoiceDevTool(work,"editor_save",{ok:true},6500);
  expect(shouldConfirmDevCompletion(work,8500)).toBe(true);
  recordVoiceDevTool(work,"editor_save",{error:"Sem permissão."},3000);
  expect(work.failureReason).toBe("Você não tem permissão para esta ação. Confira o acesso à conta ou ao recurso.");
  expect(shouldConfirmDevCompletion(work,12000)).toBe(false);
 });
 it("accepts several confirmed mutating operations as complex without replaying one id",()=>{
  const work=createVoiceDevTurn(0);
  for(let i=0;i<3;i++)recordVoiceDevTool(work,"editor_set_property",{ok:true},180,"same");
  expect(shouldConfirmDevCompletion(work,600)).toBe(false);
  for(let i=0;i<3;i++)recordVoiceDevTool(work,"editor_set_property",{ok:true},180,"different-"+i);
  expect(shouldConfirmDevCompletion(work,1400)).toBe(true);
 });
 it("does not play partial long monologues in Medium",()=>{
  const turn=createVoiceDevTurn(0);
  bufferDevSpeech(turn,"a".repeat(200_000));
  bufferDevSpeech(turn,"b".repeat(200_000));
  expect(drainDevSpeech(turn)).toEqual([]);
  bufferDevSpeech(turn,"brief");
  expect(drainDevSpeech(turn)).toEqual(["brief"]);
 });
 it("never places raw error fragments in the Skybox",()=>{
  const secret="https://private.example/ internal_secret_TOKEN_12345";
  expect(voiceFailureReason({status:403,error:secret})).toBe("Você não tem permissão para esta ação. Confira o acesso à conta ou ao recurso.");
  expect(voiceFailureReason({error:secret})).not.toContain("private.example");
 });
 it("treats status and why questions as local, explicitly bounded queries",()=>{
  expect(parseVoicePingInquiry("Gui, ainda está em andamento?")).toBe("status");
  expect(parseVoicePingInquiry("Gui, por que falhou?")).toBe("reason");
  expect(parseVoicePingInquiry("Mostre esta skill chamada status")).toBeNull();
  expect(parseVoicePingInquiry("Não fale agora")).toBeNull();
 });
});
