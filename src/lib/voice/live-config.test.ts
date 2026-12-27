import { describe, expect, it } from "vitest";
import { LIVE_MODEL, LIVE_VOICE, LIVE_WS_ENDPOINT, voiceRoute, voiceStatusLabel } from "./live-config";
describe("Gemini Live configuration", () => {
  it("uses the official live audio model and constrained websocket", () => {
    expect(LIVE_MODEL).toBe("gemini-4-live");
    expect(LIVE_VOICE).toBe("Charon");
    expect(LIVE_WS_ENDPOINT).toMatch(/^wss:\/\/generativelanguage\.googleapis\.com\//);
  });
  it("uses exact navigation allowlists, never arbitrary external URLs", () => {
    expect(voiceRoute("editor2d")).toBe("/engines?tab=interfaces");
    expect(voiceRoute("mcps")).toBe("/catalogo?tab=mcp");
    expect(voiceRoute("https://evil.example")).toBeNull();
    expect(voiceRoute("__proto__")).toBeNull();
  });
  it("exposes accessible state names", () => {
    expect(voiceStatusLabel("listening")).toBe("Ouvindo");
    expect(voiceStatusLabel("error")).toBe("Erro na conexão");
  });
});
