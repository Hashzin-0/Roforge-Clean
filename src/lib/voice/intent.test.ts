import {describe,expect,it} from "vitest";
import {parseVoiceIntent} from "./intent";
import {mergeIntentTranscript} from "./wake-word";
describe("intenção de voz",()=>{
  it("aceita apenas decisões conhecidas",()=>{
    expect(parseVoiceIntent(" AMBIGUOUS ")).toBe("ambiguous");
    expect(parseVoiceIntent("confirm")).toBe("confirm");
    expect(parseVoiceIntent("execute")).toBeNull();
  });
  it("combina transcrições sem repetir fragmentos",()=>{
    expect(mergeIntentTranscript("Oi G","Oi Gui")).toBe("Oi Gui");
  });
});
