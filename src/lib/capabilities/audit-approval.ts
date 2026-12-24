/** Human approval may resolve review indicators, but never a block or incomplete scan. */
export function canApproveAudit(status: unknown, summary: unknown): boolean {
  if (status !== "no-static-indicators" && status !== "review-required") return false;
  if (!summary || typeof summary !== "object" || !("antivirus" in summary)) return false;
  const antivirus = summary.antivirus;
  if (!antivirus || typeof antivirus !== "object" || !("status" in antivirus)) return false;
  return antivirus.status === "clean" || antivirus.status === "suspicious";
}
