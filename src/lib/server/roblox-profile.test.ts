import { describe, expect, it } from "vitest";
import { robloxProfileNames } from "./roblox-profile";
describe("Roblox profile labels", () => {
  it("prefers display name and preserves username separately", () => {
    expect(robloxProfileNames({ nickname: "Display", name: "Name", preferred_username: "User" }))
      .toEqual({ roblox_display_name: "Display", roblox_username: "User" });
  });
  it("never substitutes the numeric subject for a missing name", () => {
    expect(robloxProfileNames({ name: "\n", nickname: 123 })).toEqual({ roblox_display_name: null, roblox_username: null });
  });
});
