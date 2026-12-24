import { describe, expect, it } from "vitest";
import { studioRealtime } from "./studio-realtime";

describe("Studio Realtime subscriptions", () => {
  it("builds a Phoenix websocket URL using only the public key", () => {
    const topic = "roforge-studio:" + "a".repeat(64);
    const result = studioRealtime(topic);
    const url = new URL(result.url);
    expect(result.topic).toBe(topic);
    expect(["wss:", "ws:"]).toContain(url.protocol);
    expect(url.pathname).toBe("/realtime/v1/websocket");
    expect(url.searchParams.get("apikey")).toBeTruthy();
    expect(url.searchParams.get("vsn")).toBe("1.0.0");
  });
  it("rejects arbitrary topics and user identifiers", () => {
    for (const topic of ["roforge-studio:123", "roforge-user:abc", "roforge-pair:" + "A".repeat(64)])
      expect(() => studioRealtime(topic)).toThrow("INVALID_REALTIME_TOPIC");
  });
});
