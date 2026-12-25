import { describe, expect, it } from "vitest";
import { isVerifiedProfile } from "./profile-verification";

const personal = { slug: "jogador", accountId: "approved-id", institutional: false, hasInstitutionalOwner: false };
describe("profile verification", () => {
  it("requires an explicit account grant for a personal profile", () => {
    expect(isVerifiedProfile(personal, " other-id, approved-id ")).toBe(true);
    expect(isVerifiedProfile(personal)).toBe(false);
    expect(isVerifiedProfile(personal, "approved-id-2")).toBe(false);
    expect(isVerifiedProfile({ ...personal, accountId: null }, "approved-id")).toBe(false);
  });
  it("does not confuse an institutional alias or a claimed personal grant with the official profile", () => {
    const institutional = { ...personal, institutional: true, hasInstitutionalOwner: true };
    expect(isVerifiedProfile(institutional, "approved-id")).toBe(false);
    expect(isVerifiedProfile({ ...institutional, slug: "roforge" })).toBe(true);
    expect(isVerifiedProfile({ ...institutional, slug: "roforge", hasInstitutionalOwner: false })).toBe(false);
    expect(isVerifiedProfile({ ...personal, slug: "roforge" })).toBe(false);
  });
});
