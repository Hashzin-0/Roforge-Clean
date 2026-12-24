export type VoiceIntent = "addressed" | "farewell" | "ambient" | "ambiguous" | "confirm" | "decline";
const labels: VoiceIntent[] = ["addressed","farewell","ambient","ambiguous","confirm","decline"];
export function parseVoiceIntent(value: unknown): VoiceIntent | null {
  const label = typeof value === "string" ? value.trim().toLowerCase() : "";
  return labels.includes(label as VoiceIntent) ? label as VoiceIntent : null;
}
