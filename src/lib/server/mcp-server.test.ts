import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { handleMcpPost, handleMcpUnsupported } from "./mcp-server";

const url = "https://roforge.example/api/mcp";
const request = (method: string, params: unknown = {}, id: string | number | null = 1, headers: Record<string, string> = {}) =>
  new NextRequest(url, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...headers },
    body: JSON.stringify({ jsonrpc: "2.0", ...(id === null ? {} : { id }), method, params }) });
afterEach(() => vi.unstubAllEnvs());
describe("Roforge MCP Streamable HTTP stateless", () => {
  it("negocia protocolo e anuncia três famílias MCP", async () => {
    const response = await handleMcpPost(request("initialize", { protocolVersion: "2025-11-25", clientInfo: { name: "test", version: "1" }, capabilities: {} }));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.result.protocolVersion).toBe("2025-11-25");
    expect(Object.keys(body.result.capabilities).sort()).toEqual(["prompts", "resources", "tools"]);
    expect(response.headers.get("mcp-session-id")).toBeNull();
  });
  it("lista ferramentas stateless e live com pause/resume/schedule e descobre 2D / 3D sob demanda", async () => {
    const list = await (await handleMcpPost(request("tools/list"))).json();
    const names = list.result.tools.map((tool: { name: string }) => tool.name);
    expect(names.slice(0,6)).toEqual(["discover", "describe", "execute", "audit", "search", "validate"]);
    for (const tool of ["autentix", "multi_edit", "multi_task", "btw", "schedule", "chedule", "pause_task", "resume_task", "cancel_task", "get_task_status", "get_task_result"]) expect(names).toContain(tool);
    const detail = await (await handleMcpPost(request("tools/call", { name: "discover", arguments: { domain: "3d" } }))).json();
    const found = JSON.parse(detail.result.content[0].text);
    expect(found.capabilities.map((c: { id: string }) => c.id)).toContain("ui.edit.3d");
    expect(found.capabilities.map((c: { id: string }) => c.id)).not.toContain("ui.create.2d");
  });
  it("separa domínios V2, V2.2, V2.5 e V2.7 e expõe apenas wishlist",async()=>{
    const listed=await (await handleMcpPost(request("tools/list"))).json();
    const names=listed.result.tools.map((tool:{name:string})=>tool.name);
    expect(names).toContain("wishlist");
    expect(names).toContain("wishlist_add");
    expect(names).not.toContain("wishlist_list");
    for(const [namespace,expected] of [["v2","ui.edit.2d"],["v2.2","ui.edit.3d"],["v2.5","engine.game-editor"],["v2.7","engine.generate-3d"]] as const){
      const discovered=await (await handleMcpPost(request("tools/call",{name:"discover",arguments:{domain:namespace}}))).json();
      const items=JSON.parse(discovered.result.content[0].text).capabilities.map((v:{id:string})=>v.id);
      expect(items).toContain(expected);
      expect(items).not.toContain(namespace==="v2"?"ui.edit.3d":"ui.edit.2d");
    }
    const metadata=await (await handleMcpPost(request("tools/call",{name:"describe",arguments:{capability:"ui.create.3d"}}))).json();
    expect(JSON.parse(metadata.result.content[0].text).path).toBe("/api/v2.2/ui/create");
    const future=await (await handleMcpPost(request("tools/call",{name:"execute",arguments:{capability:"engine.game-editor",input:{}}}))).json();
    expect(future.result.isError).toBe(true);
    expect(JSON.parse(future.result.content[0].text).availability).toBe("development");
    const upcoming=await (await handleMcpPost(request("tools/call",{name:"generate_3d",arguments:{prompt:"chest"}}))).json();
    expect(upcoming.result.isError).toBe(true);
    expect(JSON.parse(upcoming.result.content[0].text).availability).toBe("soon");
    expect((await handleMcpPost(request("tools/call",{name:"wishlist",arguments:{}}))).status).toBe(401);
  });
  it("consulta jailbreaks sem executar prompts",async()=>{
    const discovery=await (await handleMcpPost(request("tools/call",{name:"discover",arguments:{domain:"catalog"}}))).json();
    expect(JSON.parse(discovery.result.content[0].text).capabilities.map((c:{id:string})=>c.id)).toContain("jailbreak.entry");
    const search=await (await handleMcpPost(request("tools/call",{name:"search",arguments:{kind:"jailbreak",q:"ASCII"}}))).json();
    expect(JSON.parse(search.result.content[0].text).results).toHaveLength(1);
    const detail=await (await handleMcpPost(request("tools/call",{name:"execute",arguments:{capability:"jailbreak.entry",input:{slug:"artprompt-ascii"}}}))).json();
    expect(JSON.parse(detail.result.content[0].text).slug).toBe("artprompt-ascii");
  });
  it("consulta metadados da Skill e recupera SKILL.md e arquivo auxiliar pelo MCP", async () => {
    const entry = await (await handleMcpPost(request("tools/call", { name: "execute",
      arguments: { capability: "catalog.entry", input: { kind: "skill", slug: "anime-panels" } } }))).json();
    expect(entry.result.isError).not.toBe(true);
    const entryText = entry.result.content[0].text;
    expect(entryText).not.toBe("{}");
    const metadata = JSON.parse(entryText);
    expect(metadata.slug).toBe("anime-panels");
    expect(metadata.content).toBeTypeOf("string");
    expect(metadata.content.length).toBeGreaterThan(0);
    expect(entry.result.structuredContent.slug).toBe("anime-panels");
    expect(entry.result.structuredContent.content).toBe(metadata.content);
    expect(metadata.files.some((file: { path: string }) => file.path === "SKILL.md")).toBe(true);

    const main = await (await handleMcpPost(request("tools/call", { name: "execute",
      arguments: { capability: "catalog.file", input: { slug: "anime-panels" } } }))).json();
    expect(main.result.isError).not.toBe(true);
    const skill = JSON.parse(main.result.content[0].text);
    expect(skill.path).toBe("SKILL.md");
    expect(skill.content).toContain("Anime");
    expect(main.result.structuredContent.content).toBe(skill.content);

    const auxiliary = await (await handleMcpPost(request("tools/call", { name: "execute",
      arguments: { capability: "catalog.file", input: { slug: "3d-interactive-ui", path: "references/spatial-composition.md" } } }))).json();
    expect(auxiliary.result.isError).not.toBe(true);
    expect(JSON.parse(auxiliary.result.content[0].text).content.length).toBeGreaterThan(100);

    const traversal = await (await handleMcpPost(request("tools/call", { name: "execute",
      arguments: { capability: "catalog.file", input: { slug: "anime-panels", path: "../manifest.json" } } }))).json();
    expect(traversal.result.isError).toBe(true);
    expect(JSON.parse(traversal.result.content[0].text).error).toBe("NOT_FOUND");
  });
  it("cria, edita e valida documento 2D pelo serviço real", async () => {
    const created = await (await handleMcpPost(request("tools/call", { name: "execute",
      arguments: { capability: "ui.create.2d", input: { name: "McpInventory" } } }))).json();
    const document = JSON.parse(created.result.content[0].text).data;
    expect(document.name).toBe("McpInventory");
    const edited = await (await handleMcpPost(request("tools/call", { name: "execute",
      arguments: { capability: "ui.edit.2d", input: { document, operations: [{ op: "setName", name: "McpInventoryUpdated" }] } } }))).json();
    const updated = JSON.parse(edited.result.content[0].text).data;
    expect(updated.name).toBe("McpInventoryUpdated");
    const validated = await (await handleMcpPost(request("tools/call", { name: "validate",
      arguments: { dimension: "2d", document: updated } }))).json();
    expect(JSON.parse(validated.result.content[0].text).valid).toBe(true);
  });
  it("exige OAuth nas ferramentas de sessão, mantendo capacidades stateless",async()=>{
    const result=await handleMcpPost(request("tools/call",{name:"pause_task",arguments:{task_id:"11111111-1111-4111-8111-111111111111"}}));
    expect(result.status).toBe(401);
    expect(result.headers.get("www-authenticate")).toContain("oauth-protected-resource");
  });
  it("nega corpo de validação inválido sem crash", async () => {
    const result = await (await handleMcpPost(request("tools/call", { name: "validate",
      arguments: { dimension: "2d", document: {} } }))).json();
    expect(result.result.isError).toBe(true);
  });
  it("lista Resources/Prompts e rejeita prompts sem request", async () => {
    const resources = await (await handleMcpPost(request("resources/list"))).json();
    const prompts = await (await handleMcpPost(request("prompts/list"))).json();
    expect(resources.result.resources).toHaveLength(3);
    expect(prompts.result.prompts).toHaveLength(2);
    const invalid = await (await handleMcpPost(request("prompts/get", { name: "build-roblox-ui-3d" }))).json();
    expect(invalid.error.code).toBe(-32602);
  });
  it("aceita notificação sem id e rejeita GET/DELETE com 405", async () => {
    expect((await handleMcpPost(request("notifications/initialized", {}, null))).status).toBe(202);
    expect((await handleMcpUnsupported(new NextRequest(url))).status).toBe(405);
  });
  it("bloqueia origem cruzada e token inválido", async () => {
    expect((await handleMcpPost(request("ping", {}, 1, { origin: "https://evil.example" }))).status).toBe(403);
    vi.stubEnv("ROFORGE_MCP_TOKEN", "secret-token");
    expect((await handleMcpPost(request("ping"))).status).toBe(401);
    expect((await handleMcpPost(request("ping", {}, 1, { authorization: "Bearer secret-token" }))).status).toBe(200);
  });
  it("rejeita protocolo não suportado, batches e métodos desconhecidos", async () => {
    expect((await handleMcpPost(request("ping", {}, 1, { "mcp-protocol-version": "1900-01-01" }))).status).toBe(400);
    const batch = new NextRequest(url, { method: "POST", headers: { "content-type": "application/json" }, body: "[]" });
    expect((await handleMcpPost(batch)).status).toBe(400);
    const unknown = await (await handleMcpPost(request("nonexistent"))).json();
    expect(unknown.error.code).toBe(-32601);
  });
  it("classifica o HTTP 400 com código JSON-RPC sem registrar payload", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const result = await handleMcpPost(request("ping", {}, 1, { "mcp-protocol-version": "1900-01-01" }));
      expect(result.status).toBe(400);
      const records = warn.mock.calls.map(([line]) => JSON.parse(String(line)));
      const logged = records.find(record => record.event === "mcp.response");
      expect(logged?.errorClass).toBe("invalid_request");
      expect(logged?.jsonRpcErrorCode).toBe(-32600);
      expect(JSON.stringify(records)).not.toContain("1900-01-01");
    } finally {
      warn.mockRestore();
    }
  });
  it("retorna um motivo estruturado para envelopes JSON-RPC inválidos", async () => {
    const invalid = new NextRequest(url, {method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"1.0",id:1,method:"ping"})});
    const response = await handleMcpPost(invalid);
    const body = await response.json();
    expect(response.status).toBe(400);
    expect(body.error.code).toBe(-32600);
    expect(body.error.data.reason).toBe("INVALID_JSONRPC_VERSION");
  });
  it("restringe complexidade e respostas excessivas", async () => {
    const large = new NextRequest(url, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping", padding: "x".repeat(2_000_001) }) });
    expect((await handleMcpPost(large)).status).toBe(413);
  });
  it("emite logs JSON correlacionáveis sem incluir payloads ou credenciais", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const response = await handleMcpPost(request("tools/call", { name: "execute",
      arguments: { capability: "catalog.entry", input: { kind: "skill", slug: "anime-panels" } } }));
    expect(response.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/i);
    const records = [...info.mock.calls, ...warn.mock.calls].map(([line]) => JSON.parse(String(line)));
    expect(records.some(record => record.event === "mcp.request" && record.requestId)).toBe(true);
    expect(records.some(record => record.event === "mcp.catalog" && record.capability === "catalog.entry" &&
      record.outcome === "success" && typeof record.durationMs === "number" && record.resultBytes > 0)).toBe(true);
    expect(records.some(record => record.event === "mcp.response" && record.responseBytes > 0)).toBe(true);
    const serialized = JSON.stringify(records);
    expect(serialized).not.toContain("Anime Panels");
    expect(serialized).not.toContain("SKILL.md");
    expect(serialized).not.toContain("secret-token");
    info.mockRestore();
    warn.mockRestore();
  });

});


describe("Auditoria independente no MCP", () => {
  it("expõe audit e a capacidade sem criar submissões", async () => {
    vi.stubEnv("ROFORGE_SANDBOX_SNAPSHOT_ID", "");
    vi.stubEnv("ROFORGE_CLAMAV_HOST", "");
    const list = await (await handleMcpPost(request("tools/list"))).json();
    expect(list.result.tools.map((tool: { name: string }) => tool.name)).toContain("audit");
    const input = { files: [{ path: "notes.txt", content: "Notas de projeto." }] };
    for (const args of [{ name: "audit", arguments: input }, { name: "execute", arguments: { capability: "security.audit", input } }]) {
      const result = await (await handleMcpPost(request("tools/call", args))).json();
      const report = JSON.parse(result.result.content[0].text);
      expect(result.result.isError).not.toBe(true);
      expect(report.status).toBe("no-static-indicators");
      expect(report.antivirus.status).toBe("disabled");
    }
  });
  it("rejeita caminhos de travessia", async () => {
    const result = await (await handleMcpPost(request("tools/call", { name: "audit", arguments: {
      files: [{ path: "../escape.txt", content: "test" }]
    } }))).json();
    expect(result.result.isError).toBe(true);
  });
});
