import {describe,it,expect,vi,afterEach} from "vitest";
import type {SupabaseClient} from "@supabase/supabase-js";
import {AssetError,validateAssetFile,PublishSchema,BindingSchema,createRobloxAuthorizeUrl} from "./studio-assets";
const input={asset_type:"Image",mime_type:"image/png",filename:"inventory.png",name:"Inventory",description:"Asset pessoal",bindings:[]};
describe("Roforge Studio Asset Resolver",()=>{
  it("aceita PNG com assinatura esperada",()=>{
    expect(()=>validateAssetFile(PublishSchema.parse(input),Buffer.from("89504e470d0a1a0a00000000","hex"))).not.toThrow();
  });
  it("bloqueia falsifica��o de formato, extens�o e tamanho",()=>{
    expect(()=>validateAssetFile(PublishSchema.parse(input),Buffer.from("<script>evil</script>"))).toThrow(AssetError);
    expect(()=>validateAssetFile(PublishSchema.parse({...input,filename:"inventory.mp3"}),Buffer.from("89504e470d0a1a0a","hex"))).toThrow();
    expect(()=>validateAssetFile(PublishSchema.parse(input),Buffer.alloc(20_000_001))).toThrow();
  });
  it("n�o aceita path traversal nem propriedades fora da lista",()=>{
    expect(PublishSchema.safeParse({...input,filename:"../evil.png"}).success).toBe(false);
    const ids={session_id:"11111111-1111-4111-8111-111111111111",documentId:"22222222-2222-4222-8222-222222222222",nodeId:"animation"};
    expect(BindingSchema.safeParse({...ids,property:"AnimationId"}).success).toBe(true);
    expect(BindingSchema.safeParse({...ids,property:"Source"}).success).toBe(false);
  });
  it("rejeita bind para sess�o n�o identificada",()=>{
    expect(BindingSchema.safeParse({session_id:"fake",documentId:"fake",nodeId:"a",property:"Image"}).success).toBe(false);
  });
});

describe("Roblox OAuth authorization start",()=>{
  afterEach(()=>vi.unstubAllEnvs());
  it("creates a scoped consent URL with PKCE and stores only a hashed state",async()=>{
    vi.stubEnv("ROBLOX_OAUTH_CLIENT_ID","client-id-test");
    vi.stubEnv("ROBLOX_OAUTH_CLIENT_SECRET","client-secret-test");
    vi.stubEnv("ROBLOX_OAUTH_ENCRYPTION_KEY","0123456789abcdef".repeat(4));
    vi.stubEnv("ROFORGE_PUBLIC_ORIGIN","https://roforge.example");
    let inserted:Record<string,unknown>|undefined;
    const db={from:()=>({insert:async(value:Record<string,unknown>)=>{inserted=value;return {error:null};}})} as unknown as SupabaseClient;
    const authorize=new URL(await createRobloxAuthorizeUrl(db,"11111111-1111-4111-8111-111111111111"));
    expect(authorize.origin+authorize.pathname).toBe("https://apis.roblox.com/oauth/v1/authorize");
    expect(authorize.searchParams.get("scope")).toBe("openid profile asset:read asset:write");
    expect(authorize.searchParams.has("prompt")).toBe(false);
    expect(authorize.searchParams.get("code_challenge_method")).toBe("S256");
    expect(authorize.searchParams.get("code_challenge")).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(authorize.searchParams.get("redirect_uri")).toBe("https://roforge.example/api/studio/roblox/callback");
    expect(inserted?.owner_id).toBe("11111111-1111-4111-8111-111111111111");
    expect(inserted?.code_verifier_cipher).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    expect(inserted?.state_hash).toBeTruthy();
    expect(inserted?.state_hash).not.toBe(authorize.searchParams.get("state"));
  });
});

