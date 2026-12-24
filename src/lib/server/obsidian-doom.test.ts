import { afterEach, describe, expect, it, vi } from "vitest";
import { listDoomNotes, readDoomNote, searchDoomNotes } from "./obsidian-doom";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
function configure(root = "Doom") {
  vi.stubEnv("OBSIDIAN_MCP_URL", "https://obsidian.example/mcp/");
  vi.stubEnv("OBSIDIAN_MCP_API_KEY", "test-key");
  vi.stubEnv("OBSIDIAN_DOOM_ROOT", root);
}
function mockMcp(value: unknown, sse = false) {
  const requests: Array<{ method: string; params?: { name?: string; arguments?: unknown } }> = [];
  vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as { id?: number; method: string; params?: { name?: string; arguments?: unknown } };
    requests.push(body);
    if (!body.id) return new Response(null, { status: 202 });
    const result = body.method === "initialize" ? { protocolVersion: "2025-06-18" } :
      { content: [{ type: "text", text: JSON.stringify(value) }] };
    const response = JSON.stringify({ jsonrpc: "2.0", id: body.id, result });
    return new Response(sse ? "event: message\ndata: " + response + "\n\n" : response, {
      headers: { "content-type": sse ? "text/event-stream" : "application/json" }
    });
  }));
  return requests;
}
describe("Obsidian Doom MCP", () => {
  it("fails closed without configuration", async () => {
    vi.stubEnv("OBSIDIAN_MCP_URL", "");
    await expect(readDoomNote("note.md")).rejects.toThrow("OBSIDIAN_MCP_UNCONFIGURED");
  });
  it("reads through MCP with the configured root and supports SSE", async () => {
    configure();
    const calls = mockMcp({ path: "Doom/Animation/note.md", content: "reference" }, true);
    expect(await readDoomNote("Animation/note.md")).toEqual({ path: "Animation/note.md", content: "reference", source: "obsidian-mcp" });
    expect(calls.map(x => x.method)).toEqual(["initialize", "notifications/initialized", "tools/call"]);
    expect(calls[2].params).toEqual({ name: "vault_read", arguments: { path: "Doom/Animation/note.md" } });
  });
  it("rejects traversal, hidden paths and non-notes before fetching", async () => {
    configure();
    const calls = mockMcp({});
    for (const path of ["../private.md", ".obsidian/config.md", "a\\b.md", "/other.md", "file.js"])
      await expect(readDoomNote(path)).rejects.toThrow("INVALID_VAULT_PATH");
    expect(calls).toHaveLength(0);
  });
  it("limits search results to the configured vault root", async () => {
    configure();
    mockMcp([{ filename: "Doom/a.md", score: 1 }, { filename: "Private/b.md", score: 2 }]);
    expect(await searchDoomNotes("animation")).toEqual([{ path: "a.md", score: 1 }]);
  });
  it("lists only visible notes and directories", async () => {
    configure(".");
    mockMcp({ files: ["a.md", "folder/", ".obsidian/", "secret.json", "../"] });
    expect((await listDoomNotes()).entries).toEqual(["a.md", "folder/"]);
  });
  it("refuses non-loopback HTTP endpoints", async () => {
    configure(); vi.stubEnv("OBSIDIAN_MCP_URL", "http://example.com/mcp/");
    await expect(readDoomNote("a.md")).rejects.toThrow("OBSIDIAN_MCP_INVALID_URL");
  });
});
