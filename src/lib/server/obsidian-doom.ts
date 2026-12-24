import { z } from "zod";

// The Obsidian endpoint is configured by the server operator, never by an MCP caller.
export class DoomVaultError extends Error {
  constructor(public readonly code: string) { super(code); }
}
const fail = (code: string): never => { throw new DoomVaultError(code); };
const MAX_RESPONSE = 2_000_000;
const notePath = z.string().min(1).max(500);
function cleanPath(value: string, allowRoot = false): string {
  if (allowRoot && value === ".") return "";
  if (!value || value.length > 500 || /[\\:\x00-\x1f\x7f]/.test(value)) return fail("INVALID_VAULT_PATH");
  const parts = value.split("/");
  if (parts.some(part => !part || part.startsWith(".") || part === "..")) return fail("INVALID_VAULT_PATH");
  return parts.join("/");
}
function configuration() {
  const raw = process.env.OBSIDIAN_MCP_URL;
  const key = process.env.OBSIDIAN_MCP_API_KEY;
  const root = process.env.OBSIDIAN_DOOM_ROOT;
  if (!raw || !key || !root) return fail("OBSIDIAN_MCP_UNCONFIGURED");
  let url: URL;
  try { url = new URL(raw); } catch { return fail("OBSIDIAN_MCP_INVALID_URL"); }
  const loopback = ["127.0.0.1", "[::1]", "localhost"].includes(url.hostname);
  if ((url.protocol !== "https:" && !(url.protocol === "http:" && loopback)) ||
      url.username || url.password || url.search || url.hash) return fail("OBSIDIAN_MCP_INVALID_URL");
  return { url: url.toString(), key, root: cleanPath(root, true) };
}
async function readLimited(response: Response, id?: number): Promise<string> {
  if (!response.body) return "";
  const reader = response.body.getReader(), decoder = new TextDecoder();
  const sse = response.headers.get("content-type")?.includes("text/event-stream");
  let text = "", bytes = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > MAX_RESPONSE) return fail("OBSIDIAN_MCP_RESPONSE_TOO_LARGE");
      text += decoder.decode(chunk.value, { stream: true });
      if (sse && id !== undefined) {
        for (const event of text.split(/\r?\n\r?\n/).slice(0, -1)) {
          const data = event.split(/\r?\n/).filter(line => line.startsWith("data:"))
            .map(line => line.slice(5).trimStart()).join("\n");
          if (!data) continue;
          try {
            const parsed = JSON.parse(data);
            if (parsed.id === id) return data;
          } catch { /* Ignore notifications and incomplete non-JSON events. */ }
        }
      }
    }
    return text + decoder.decode();
  } finally { await reader.cancel().catch(() => {}); }
}
const rpcResponse = z.object({ jsonrpc: z.literal("2.0"), id: z.number(), result: z.unknown().optional(),
  error: z.unknown().optional() });
async function invoke(tool: "vault_list" | "vault_read" | "vault_read_binary" | "search_simple", args: Record<string, unknown>) {
  const cfg = configuration();
  let session: string | null = null, version = "2025-06-18";
  async function post(method: string, params: unknown, id?: number) {
    const headers: Record<string, string> = { "Content-Type": "application/json",
      Accept: "application/json, text/event-stream", Authorization: "Bearer " + cfg.key,
      "MCP-Protocol-Version": version };
    if (session) headers["Mcp-Session-Id"] = session;
    let response: Response;
    try {
      response = await fetch(cfg.url, { method: "POST", headers, redirect: "error", cache: "no-store",
        body: JSON.stringify({ jsonrpc: "2.0", ...(id === undefined ? {} : { id }), method, params }),
        signal: AbortSignal.timeout(20000) });
    } catch { return fail("OBSIDIAN_MCP_UNREACHABLE"); }
    if (!response.ok) return fail("OBSIDIAN_MCP_HTTP_ERROR");
    if (method === "initialize") session = response.headers.get("mcp-session-id");
    if (id === undefined) { await response.body?.cancel(); return null; }
    let body: unknown;
    try { body = JSON.parse(await readLimited(response, id)); } catch (error) {
      if (error instanceof DoomVaultError) throw error;
      return fail("OBSIDIAN_MCP_INVALID_RESPONSE");
    }
    const parsed = rpcResponse.safeParse(body);
    if (!parsed.success || parsed.data.id !== id || parsed.data.error || parsed.data.result === undefined)
      return fail("OBSIDIAN_MCP_RPC_ERROR");
    return parsed.data.result;
  }
  const init = z.object({ protocolVersion: z.enum(["2025-03-26", "2025-06-18", "2025-11-25"]) })
    .safeParse(await post("initialize", { protocolVersion: version, capabilities: {},
      clientInfo: { name: "roforge-doom", version: "1.0.0" } }, 1));
  if (!init.success) return fail("OBSIDIAN_MCP_UNSUPPORTED_VERSION");
  version = init.data.protocolVersion;
  await post("notifications/initialized", {});
  const result = z.object({ isError: z.boolean().optional(),
    content: z.array(z.object({ type: z.string(), text: z.string().optional() }).passthrough()) }).safeParse(
    await post("tools/call", { name: tool, arguments: args }, 2));
  if (!result.success || result.data.isError) return fail("OBSIDIAN_MCP_TOOL_ERROR");
  if (tool === "vault_read_binary") return result.data.content;
  const content = result.data.content.find(block => block.type === "text")?.text;
  if (!content) return fail("OBSIDIAN_MCP_INVALID_RESPONSE");
  try { return JSON.parse(content) as unknown; } catch { return fail("OBSIDIAN_MCP_INVALID_RESPONSE"); }
}
const assetExtension = /\.(png|jpe?g|webp|gif|svg|wav|ogg|mp3|flac|fbx|gltf|glb|rbxm|rbxmx|mp4|mov)$/i;
function withinRoot(relative: string, root: string) {
  return root ? root + "/" + relative : relative;
}
export async function readDoomNote(path: string) {
  const cfg = configuration(), relative = cleanPath(notePath.parse(path));
  if (!relative.toLowerCase().endsWith(".md")) return fail("INVALID_VAULT_PATH");
  const full = withinRoot(relative, cfg.root);
  const result = z.object({ path: z.string(), content: z.string().max(128000) }).safeParse(
    await invoke("vault_read", { path: full }));
  if (!result.success || result.data.path !== full) return fail("OBSIDIAN_MCP_INVALID_NOTE");
  return { path: relative, content: result.data.content, source: "obsidian-mcp" as const };
}
export async function listDoomNotes(path = ".") {
  const cfg = configuration(), relative = cleanPath(path, true);
  const full = relative ? withinRoot(relative, cfg.root) : cfg.root;
  const result = z.object({ files: z.array(z.string()) }).safeParse(await invoke("vault_list", { path: full }));
  if (!result.success) return fail("OBSIDIAN_MCP_INVALID_RESPONSE");
  return { path, entries: result.data.files.filter(name => {
    const part = name.endsWith("/") ? name.slice(0, -1) : name;
    try { return !part.includes("/") && cleanPath(part) === part && (name.endsWith("/") || part.toLowerCase().endsWith(".md") || assetExtension.test(part)); }
    catch { return false; }
  }).slice(0, 1000) };
}
export async function searchDoomNotes(query: string) {
  const cfg = configuration();
  const result = z.array(z.object({ filename: z.string(), score: z.number() }).passthrough()).safeParse(
    await invoke("search_simple", { query: z.string().trim().min(2).max(120).parse(query),
      maxResults: 100, maxMatchesPerFile: 1, contextLength: 100 }));
  if (!result.success) return fail("OBSIDIAN_MCP_INVALID_RESPONSE");
  return result.data.flatMap(item => {
    if (cfg.root && !item.filename.startsWith(cfg.root + "/")) return [];
    const path = cfg.root ? item.filename.slice(cfg.root.length + 1) : item.filename;
    try {
      if (cleanPath(path) !== path || !path.toLowerCase().endsWith(".md")) return [];
      return [{ path, score: item.score }];
    } catch { return []; }
  }).slice(0, 30);
}

export async function readDoomAsset(path: string) {
  const cfg = configuration(), relative = cleanPath(notePath.parse(path));
  if (!assetExtension.test(relative)) return fail("INVALID_VAULT_PATH");
  const blocks = await invoke("vault_read_binary", { path: withinRoot(relative, cfg.root), as: "bytes" });
  const content = z.array(z.object({ type: z.string(), data: z.string().optional(),
    mimeType: z.string().optional(), resource: z.object({ blob: z.string().optional(),
      text: z.string().optional(), mimeType: z.string().optional() }).passthrough().optional()
  }).passthrough()).safeParse(blocks);
  if (!content.success) return fail("OBSIDIAN_MCP_INVALID_RESPONSE");
  for (const block of content.data) {
    const bytes = block.type === "image" || block.type === "audio" ? block.data : block.resource?.blob;
    const text = block.type === "resource" ? block.resource?.text : undefined;
    if (bytes && bytes.length <= 699052 && /^[A-Za-z0-9+/]*={0,2}$/.test(bytes))
      return { path: relative, source: "obsidian-mcp", mimeType: block.mimeType ?? block.resource?.mimeType, base64: bytes };
    if (text && relative.toLowerCase().endsWith(".svg") && text.length <= 524288)
      return { path: relative, source: "obsidian-mcp", mimeType: "image/svg+xml", text };
  }
  return fail("OBSIDIAN_MCP_ASSET_UNAVAILABLE");
}
