// Roblox OpenID Connect claims are mutable display labels. Keep sub as the identity key.
export function robloxProfileNames(user: { name?: unknown; nickname?: unknown; preferred_username?: unknown }) {
  const label = (value: unknown): string | null => {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    return trimmed && trimmed.length <= 100 && !/[\x00-\x1f\x7f]/.test(trimmed) ? trimmed : null;
  };
  const username = label(user.preferred_username);
  return { roblox_display_name: label(user.nickname) ?? label(user.name) ?? username, roblox_username: username };
}
