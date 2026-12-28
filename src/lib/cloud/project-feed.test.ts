import { describe, expect, it } from "vitest";
import {
  missingProjectFeed, patchProject, ProjectDeltaBuffer, projectChangeSchema, projectFeedSchema, type ProjectSummary,
} from "./project-feed";

function id(n: number) { return "11111111-1111-4111-8111-" + n.toString().padStart(12, "0"); }
function row(n: number, revision = 1, updated = "2026-12-28T20:00:12.123000+00:00"): ProjectSummary {
  return { id: id(n), name: "Planta " + n, live_revision: revision, live_session_id: null, updated_at: updated };
}

describe("private project delta", () => {
  it("does not apply gap events early or reapply already seen revisions", () => {
    const buffer = new ProjectDeltaBuffer();
    buffer.reset(10);
    buffer.add({ revision: 12, id: id(2), summary: row(2) });
    expect(buffer.drain()).toEqual([]);
    expect(buffer.gap).toBe(true);
    buffer.add({ revision: 11, id: id(1), summary: null });
    expect(buffer.drain().map((e) => [e.revision, e.summary !== null])).toEqual([[11, false], [12, true]]);
    buffer.add({ revision: 11, id: id(1), summary: row(1) });
    expect(buffer.drain()).toEqual([]);
    expect(buffer.cursor).toBe(12);
  });

  it("drops pre-snapshot events while keeping messages that arrived during the read", () => {
    const buffer = new ProjectDeltaBuffer();
    buffer.add({ revision: 1, id: id(1), summary: row(1) });
    buffer.add({ revision: 4, id: id(4), summary: null });
    expect(buffer.drain()).toEqual([]);
    buffer.reset(3);
    expect(buffer.drain().map((e) => e.id)).toEqual([id(4)]);
  });

  it("changes only the affected summary, orders the window and preserves unchanged object references", () => {
    const a = row(1), b = row(2);
    const rows = [b, a];
    const latest = row(1, 3, "2026-12-28T20:00:12.123001+00:00");
    const next = patchProject(rows, a.id, latest);
    expect(next).toEqual([latest, b]);
    expect(next[1]).toBe(b);
    expect(patchProject(next, latest.id, { ...latest })).toBe(next);
    expect(patchProject(next, latest.id, row(1, 2))).toBe(next);
    expect(patchProject(next, latest.id, null)).toEqual([b]);
    expect(patchProject(next, id(9), null)).toBe(next);
  });

  it("keeps only the page and a spare row, including timestamp ties", () => {
    let rows: ProjectSummary[] = [];
    for (let n = 1; n <= 125; n++) rows = patchProject(rows, id(n), row(n));
    expect(rows).toHaveLength(101);
    expect(rows[0].id).toBe(id(125));
    expect(rows[100].id).toBe(id(25));
  });

  it("validates row identity, safe revision, and strips document fields from a feed response", () => {
    const change = { id: id(1), revision: 1, summary: { ...row(1), document_json: { private: true } } };
    expect(projectChangeSchema.parse(change).summary).not.toHaveProperty("document_json");
    expect(projectChangeSchema.safeParse({ ...change, id: id(2) }).success).toBe(false);
    expect(projectChangeSchema.safeParse({ ...change, revision: Number.MAX_SAFE_INTEGER + 1 }).success).toBe(false);
    expect(projectFeedSchema.safeParse({ type: "snapshot", cursor: 0, projects: [], active: null }).success).toBe(true);
    expect(missingProjectFeed({ code: "PGRST202" })).toBe(true);
    expect(missingProjectFeed({ code: "42501" })).toBe(false);
  });
});
