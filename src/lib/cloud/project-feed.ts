import { z } from "zod";

const revision = z.number().int().safe().nonnegative();
export const projectSummarySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  updated_at: z.string().datetime({ offset: true }),
  live_revision: revision.default(0),
  live_session_id: z.string().uuid().nullable().default(null),
});
export type ProjectSummary = z.output<typeof projectSummarySchema>;

export const projectChangeSchema = z.object({
  revision: revision.positive(),
  id: z.string().uuid(),
  summary: projectSummarySchema.nullable(),
}).refine((change) => !change.summary || change.summary.id === change.id);
export type ProjectChange = z.output<typeof projectChangeSchema>;

export const projectFeedSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("snapshot"), cursor: revision,
    projects: z.array(projectSummarySchema).max(101), active: projectSummarySchema.nullable(),
  }),
  z.object({
    type: z.literal("delta"), cursor: revision,
    has_more: z.boolean(), changes: z.array(projectChangeSchema).max(128),
  }),
]);

export const PROJECT_COLUMNS = "id,name,updated_at,live_revision,live_session_id";
export const PROJECT_LIMIT = 100;

// Date.parse drops sub-millisecond precision; retain PostgreSQL's microseconds
// so the same cutoff is used by the browser and the ordered server window.
function time(value: string) {
  const fractional = /\.(\d+)/.exec(value)?.[1] ?? "";
  return Date.parse(value) * 1000 + Number(fractional.padEnd(6, "0").slice(3, 6));
}

function recency(a: ProjectSummary, b: ProjectSummary) {
  return time(b.updated_at) - time(a.updated_at) || b.id.localeCompare(a.id);
}

export function patchProject(rows: ProjectSummary[], id: string, summary: ProjectSummary | null) {
  const current = rows.find((row) => row.id === id);
  if (!summary) return current ? rows.filter((row) => row.id !== id) : rows;
  if (current && (current.live_revision > summary.live_revision ||
    (current.live_revision === summary.live_revision && time(current.updated_at) > time(summary.updated_at)))) return rows;
  if (current && current.live_revision === summary.live_revision && current.updated_at === summary.updated_at &&
    current.live_session_id === summary.live_session_id && current.name === summary.name) return rows;
  return [...rows.filter((row) => row.id !== id), summary].sort(recency).slice(0, PROJECT_LIMIT + 1);
}

export function missingProjectFeed(error: { code?: string } | null) {
  return error?.code === "PGRST202" || error?.code === "42883";
}

const WINDOW = 512;

// Persistent feed revisions, not socket arrival order, determine what is safe
// to replay. A gap stays a gap until SQL returns the missing events.
export class ProjectDeltaBuffer {
  private next = new Map<number, ProjectChange>();
  cursor: number | null = null;

  add(change: ProjectChange) {
    if (this.cursor !== null && change.revision <= this.cursor) return;
    this.next.set(change.revision, change);
    // Bound memory if transport stays alive but recovery requests are failing.
    if (this.next.size > WINDOW) {
      const smallest = Math.min(...this.next.keys());
      this.next.delete(smallest);
    }
  }

  reset(cursor: number) {
    this.cursor = cursor;
    for (const key of this.next.keys()) if (key <= cursor) this.next.delete(key);
  }

  drain() {
    const result: ProjectChange[] = [];
    if (this.cursor === null) return result;
    for (let n = this.cursor + 1; this.next.has(n); n++) {
      const change = this.next.get(n)!;
      this.next.delete(n);
      this.cursor = n;
      result.push(change);
    }
    return result;
  }

  get gap() { return this.cursor !== null && this.next.size > 0 && !this.next.has(this.cursor + 1); }
}
