import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

describe("Gemini Live ephemeral token security", () => {
  it("rejects calls from a foreign origin without contacting provider", async () => {
    const result = await POST(new NextRequest("https://roforge.app/api/v1/voice/live-token", {
      method: "POST",
      headers: { origin: "https://attacker.invalid", host: "roforge.app" }
    }));
    expect(result.status).toBe(403);
    expect((await result.json()).error).toBe("ORIGIN_NOT_ALLOWED");
  });
  it("requires Supabase authentication for same-origin requests", async () => {
    const result = await POST(new NextRequest("https://roforge.app/api/v1/voice/live-token", {
      method: "POST",
      headers: { origin: "https://roforge.app", host: "roforge.app" }
    }));
    expect(result.status).toBe(401);
    expect(result.headers.get("Cache-Control")).toContain("no-store");
  });
});
