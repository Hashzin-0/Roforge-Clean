import { afterEach, describe, expect, it, vi } from "vitest";
import { openDiscordToken, sealDiscordToken, verifiedTokenExpiry } from "./discord-delegation";

afterEach(()=>vi.unstubAllEnvs());
describe("delegação Discord",()=>{
  it("cifra tokens e vincula a cifra ao usuário",()=>{
    vi.stubEnv("ROFORGE_DISCORD_TOKEN_KEY","a".repeat(32));
    const encrypted=sealDiscordToken("access-token","owner");
    expect(encrypted).not.toContain("access-token");
    expect(openDiscordToken(encrypted,"owner")).toBe("access-token");
    expect(()=>openDiscordToken(encrypted,"other")).toThrow();
    expect(()=>openDiscordToken(encrypted.slice(0,-4)+"AAAA","owner")).toThrow();
  });
  it("recusa chave ausente e tokens vencidos",()=>{
    vi.stubEnv("ROFORGE_DISCORD_TOKEN_KEY","");
    expect(()=>sealDiscordToken("token","owner")).toThrow();
    const jwt=(exp:number)=>"a."+Buffer.from(JSON.stringify({exp})).toString("base64url")+".b";
    expect(()=>verifiedTokenExpiry(jwt(1))).toThrow();
    expect(Date.parse(verifiedTokenExpiry(jwt(Math.floor(Date.now()/1000)+3600)))).toBeGreaterThan(Date.now());
  });
});
