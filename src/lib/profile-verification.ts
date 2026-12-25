// Verification is assigned by the project, never inferred from a display name,
// Google sign-in, resource badges or editable user metadata.
export function isVerifiedProfile(
  profile: { slug: string; accountId: string | null; institutional: boolean; hasInstitutionalOwner: boolean },
  approvedAccountIds = "",
): boolean {
  if (profile.institutional) return profile.slug === "roforge" && profile.hasInstitutionalOwner;
  return profile.accountId !== null && approvedAccountIds.split(",").some(id => id.trim() === profile.accountId);
}
