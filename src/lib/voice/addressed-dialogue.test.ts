import {describe,expect,it,vi} from "vitest";
import {AddressConfirmation,CONFIRM_FOR_MS,confirmedTurn,isWakeGreeting,resolveAddressIntent,wakeToIntent} from "./addressed-dialogue";
import {appendWakeTranscript,localVoiceIntent} from "./wake-word";

describe("routing on a live socket",()=>{
  it("retains an explicit vocative fragmented across standby activation",()=>{
    const wake=appendWakeTranscript("Olá G","ui, desenhe no editor");
    const text=wakeToIntent(wake,"ui, desenhe no editor");
    expect(text).toBe("Olá Gui, desenhe no editor");
    expect(localVoiceIntent(text,true)).toBe("addressed");
    expect(localVoiceIntent("ui, desenhe no editor",true)).toBe("ambiguous");
  });
  it.each(["Gui!","Olá, Gui.","E aí Gui?"])("a greeting opens the conversation, not tools: %s",text=>expect(isWakeGreeting(text)).toBe(true));
  it.each(["Gui, abra o catálogo!","Olá, Gui, me ajude","Você consegue, Gui?","Tchau, Gui!"])("not a bare wake: %s",text=>expect(isWakeGreeting(text)).toBe(false));
  it("only consults the optional contextual path for undecided input",async()=>{
    const classify=vi.fn().mockResolvedValue("addressed");
    expect(await resolveAddressIntent(localVoiceIntent("Oi Pedro",true),classify)).toBe("ambient");
    expect(await resolveAddressIntent(localVoiceIntent("Gui, navegue para o catálogo",true),classify)).toBe("addressed");
    expect(classify).not.toHaveBeenCalled();
    expect(await resolveAddressIntent(localVoiceIntent("Navegue até lá",true),classify)).toBe("ambiguous");
    expect(classify).toHaveBeenCalledTimes(1);
  });
  it("does not authorize uncertainty if no consent/session/provider result; silence for known ambient",async()=>{
    for(const result of [null,"invalid","confirm","ambiguous","addressed","farewell"]){
      expect(await resolveAddressIntent("ambiguous",async()=>result)).toBe("ambiguous");
    }
    expect(await resolveAddressIntent("ambiguous",async()=>{throw Error();})).toBe("ambiguous");
    expect(await resolveAddressIntent(null,async()=>null)).toBeNull();
    expect(await resolveAddressIntent("ambiguous",async()=>"ambient")).toBe("ambient");
  });
  it("understands a direct trailing vocative without opening standby to mentions",()=>{
    expect(localVoiceIntent("Você consegue navegar até as skills, Gui?",true)).toBe("addressed");
    expect(localVoiceIntent("Você consegue navegar até as skills, Gui?",false)).toBeNull();
    for(const text of ["Disse pra você chamar o Gui","Você consegue chamar o Gui?","Você sabe o que o João disse, Gui?","Maria, você consegue abrir o catálogo?","Ele disse: ‘abra o catálogo, Gui’"]){
      expect(localVoiceIntent(text,true)).not.toBe("addressed");
    }
  });
  it("only replays the exact original once after a timely, explicit yes",()=>{
    const c=new AddressConfirmation();
    const original='Navegue até as “skills”.';c.hold(original);
    expect(c.context(10)).toBeUndefined();
    expect(c.ask(15)).toBe(true);expect(c.ask(16)).toBe(false);
    expect(localVoiceIntent("sim",true,c.waiting)).toBe("confirm");
    const request=c.consume(19)!;
    expect(request).toBe(original);
    expect(confirmedTurn(request).clientContent.turns[0].parts[0].text).toContain(JSON.stringify(original));
    expect(c.consume(20)).toBeUndefined();
  });
  it("negative, expired or superseded clarification never releases an old request",()=>{
    const c=new AddressConfirmation();
    c.hold("um");c.ask(0);expect(localVoiceIntent("Não",true,c.waiting)).toBe("decline");c.clear();
    expect(c.consume(9)).toBeUndefined();c.hold("dois");c.ask(10);
    expect(c.consume(10+CONFIRM_FOR_MS+1)).toBeUndefined();
    c.hold("três");c.ask(10);c.hold("quatro");
    expect(c.consume(12)).toBeUndefined();
  });
});
