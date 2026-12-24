const MAX_UDIM2_DECIMAL_PLACES = 6;
const UDIM2_DECIMAL_PATTERN = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

/** Limits inspector-entered values to the precision reliably useful for Roblox UI scale values. */
export function normalizeUdim2Number(value: number): number {
  if (!Number.isFinite(value) || Math.abs(value) >= 1e21) return value;
  return Number(value.toFixed(MAX_UDIM2_DECIMAL_PLACES));
}

/** Formats a Scale component using the inspector's empty-zero convention. */
export function formatUdim2Scale(value: number): string {
  const normalized = normalizeUdim2Number(value);
  return normalized === 0 ? "" : String(normalized);
}

/**
 * Parses Roblox-style compact Scale input.
 * One value applies to both axes; two comma-separated values map to X and Y.
 */
export function parseUdim2ScaleInput(input: string): { x: number; y: number } | null {
  const parts = input.split(",");
  if (parts.length > 2) return null;
  const normalizedParts = parts.map((part) => part.trim());
  if (normalizedParts.some((part) => !UDIM2_DECIMAL_PATTERN.test(part))) return null;
  const numbers = normalizedParts.map(Number);
  if (numbers.some((number) => !Number.isFinite(number))) return null;
  if (numbers.length === 1) {
    const value = normalizeUdim2Number(numbers[0]);
    return { x: value, y: value };
  }
  return {
    x: normalizeUdim2Number(numbers[0]),
    y: normalizeUdim2Number(numbers[1])
  };
}
