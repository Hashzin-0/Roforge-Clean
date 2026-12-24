import { isIP } from "node:net";
import { parseDocument } from "yaml";
import { SaxesParser } from "saxes";
import type { Audit, PackageFile } from "./converter";
import { auditCapability } from "./converter";

export type PublicationKind = "skill"|"agent"|"mcp"|"api"|"diretriz"|"vault"|"asset"|"plugin"|"template"|"script";
export type FormatCheck = { ok: true; format: string } | { ok: false; reason: string };

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const nonempty = (v: unknown) => typeof v === "string" && v.trim().length > 0;
export function publicEndpoint(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    return url.protocol === "https:" && !url.username && !url.password && !url.hash &&
      !isIP(host) && host.includes(".") && !/(?:^|\.)(?:localhost|local|internal|test|invalid)$/.test(host);
  } catch { return false; }
}
function yamlObject(text: string): unknown {
  if (text.length > 100_000) return null;
  try {
    const doc = parseDocument(text, { uniqueKeys: true });
    if (doc.errors.length || doc.warnings.length) return null;
    return doc.toJS({ maxAliasCount: 0 }) as unknown;
  } catch { return null; }
}
function frontmatter(text: string): Record<string, unknown> | null {
  const match = text.replace(/^\uFEFF/, "").match(/^---\r?\n([\s\S]{1,16384}?)\r?\n---(?:\r?\n|$)/);
  if (!match) return null;
  const value = yamlObject(match[1]);
  return object(value) ? value : null;
}
function jsonOrYaml(file: PackageFile): unknown {
  if (file.encoding) return null;
  return yamlObject(file.content);
}
function bytes(file: PackageFile): Buffer {
  return Buffer.from(file.content, file.encoding === "base64" ? "base64" : "utf8");
}
function validSvg(file: PackageFile): boolean {
  if (file.encoding || !/\.svg$/i.test(file.path)) return false;
  try {
    const parser = new SaxesParser({xmlns:false});
    let root = false, depth = 0, nodes = 0;
    parser.on("doctype",()=>{throw new Error("DTD");});
    parser.on("processinginstruction",()=>{throw new Error("PI");});
    parser.on("error",()=>{throw new Error("XML");});
    parser.on("opentag",tag=>{
      if (++depth > 64 || ++nodes > 20000) throw new Error("LIMIT");
      if (!root) {if (tag.name !== "svg") throw new Error("ROOT"); root=true;}
      if (/^(script|foreignObject|iframe|object|embed)$/i.test(tag.name)) throw new Error("ACTIVE");
      for (const [name,value] of Object.entries(tag.attributes)) {
        if (/^on/i.test(name) || /(?:^|:)href$/i.test(name) && !value.startsWith("#") ||
            /javascript:|@import|url\(\s*["']?(?!#)/i.test(value)) throw new Error("ACTIVE");
      }
    });
    parser.on("closetag",()=>{depth--;});
    parser.write(file.content).close();
    return root && depth === 0 && !/@import|javascript:/i.test(file.content);
  } catch { return false; }
}
function validPng(b: Buffer): boolean {
  let offset=8, chunks=0, image=false;
  while (offset+12<=b.length && ++chunks<=20000) {
    const length=b.readUInt32BE(offset), type=b.toString("ascii",offset+4,offset+8);
    if (length>b.length-offset-12 || !/^[A-Za-z]{4}$/.test(type)) return false;
    let crc=0xffffffff;
    for(let i=offset+4;i<offset+8+length;i++) {
      crc^=b[i];
      for(let bit=0;bit<8;bit++) crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    if (((crc^0xffffffff)>>>0)!==b.readUInt32BE(offset+8+length)) return false;
    if (chunks===1 && (type!=="IHDR" || length!==13 || !b.readUInt32BE(offset+8) || !b.readUInt32BE(offset+12) ||
        b.readUInt32BE(offset+8)>16384 || b.readUInt32BE(offset+12)>16384)) return false;
    if (type==="IDAT") image=true;
    offset+=length+12;
    if (type==="IEND") return length===0 && image && offset===b.length;
  }
  return false;
}
function assetFormat(file: PackageFile): string | null {
  const b = bytes(file), ext = file.path.split(".").pop()?.toLowerCase();
  const at = (s: string, offset = 0) => b.subarray(offset, offset + s.length).equals(Buffer.from(s, "binary"));
  if (ext === "png" && b.length >= 33 && at("\x89PNG\r\n\x1a\n") && validPng(b)) return "png";
  if (["jpg","jpeg"].includes(ext ?? "") && b.length >= 4 && at("\xff\xd8\xff") && b[b.length-2]===0xff && b[b.length-1]===0xd9) return "jpeg";
  if (ext === "webp" && b.length >= 16 && at("RIFF") && at("WEBP",8) && b.readUInt32LE(4)+8===b.length) return "webp";
  if (ext === "gif" && b.length >= 13 && (at("GIF87a") || at("GIF89a")) && b[b.length-1]===0x3b) return "gif";
  if (ext === "wav" && b.length >= 44 && at("RIFF") && at("WAVE",8) && b.readUInt32LE(4)+8===b.length) return "wav";
  if (ext === "ogg" && b.length >= 27 && at("OggS")) return "ogg";
  if (ext === "mp3" && b.length >= 10 && (at("ID3") || b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return "mp3";
  if (ext === "glb" && b.length >= 20 && at("glTF") && b.readUInt32LE(4) === 2 && b.readUInt32LE(8) === b.length) {
    const jsonLength = b.readUInt32LE(12);
    if (b.readUInt32LE(16) !== 0x4e4f534a || jsonLength > b.length - 20 || jsonLength % 4) return null;
    try {
      const json: unknown = JSON.parse(b.subarray(20,20+jsonLength).toString("utf8"));
      if (!object(json) || !object(json.asset) || json.asset.version !== "2.0") return null;
      // External resources and embedded data URIs require separate inspection.
      if (JSON.stringify(json).match(/"uri"\s*:/i)) return null;
      const offset = 20 + jsonLength;
      if (offset < b.length && (offset + 8 > b.length || b.readUInt32LE(offset + 4) !== 0x004e4942 ||
          offset + 8 + b.readUInt32LE(offset) !== b.length)) return null;
      return "glb";
    } catch { return null; }
  }
  return null;
}

/** Header checks identify supported formats. Antivirus and content checks remain separate. */
export function checkPublicationFormat(kind: PublicationKind, files: PackageFile[]): FormatCheck {
  if (!files.length || files.length > 80) return {ok:false,reason:"Nenhum arquivo suportado foi enviado."};
  let size = 0;
  const seen = new Set<string>();
  for (const file of files) {
    const path = file.path.toLowerCase();
    if (!/^[a-z0-9_./ ()-]+$/i.test(file.path) || path.split("/").some(s=>!s||s==="."||s==="..") || seen.has(path))
      return {ok:false,reason:"Caminho inválido ou duplicado."};
    seen.add(path);
    if (file.encoding === "base64" && !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(file.content))
      return {ok:false,reason:"Base64 inválido."};
    const length = bytes(file).length;
    size += length;
    if (length > 1_000_000 || size > 1_500_000) return {ok:false,reason:"Limite de tamanho excedido."};
  }
  const textual = files.filter(f=>!f.encoding);
  if (kind === "skill") {
    const main = textual.find(f=>/(?:^|\/)SKILL\.md$/i.test(f.path));
    const header = main && frontmatter(main.content);
    if (header && nonempty(header.name) && nonempty(header.description)) return {ok:true,format:"Agent Skills / SKILL.md"};
  } else if (kind === "agent") {
    const main = textual.find(f=>/(?:^|\/)(?:AGENT\.md|[^/]+\.agent\.md|[^/]+\.md)$/i.test(f.path) && frontmatter(f.content));
    const header = main && frontmatter(main.content);
    if (header && nonempty(header.description) && (nonempty(header.name) || /\.agent\.md$/i.test(main!.path)))
      return {ok:true,format:"Claude / VS Code agent"};
  } else if (kind === "mcp") {
    for (const file of textual) {
      const value = jsonOrYaml(file);
      if (!object(value)) continue;
      if (publicEndpoint(String(value.url ?? ""))) return {ok:true,format:"MCP HTTP endpoint"};
      const servers = value.mcpServers ?? value.servers;
      if (object(servers) && Object.values(servers).length && Object.values(servers).every(s=>
        object(s) && (publicEndpoint(String(s.url ?? "")) || nonempty(s.command))))
        return {ok:true,format:"MCP server configuration"};
    }
  } else if (kind === "api") {
    for (const file of textual) {
      const value = jsonOrYaml(file);
      if (object(value) && (nonempty(value.openapi) || value.swagger === "2.0") && object(value.info) && object(value.paths))
        return {ok:true,format:"OpenAPI"};
    }
  } else if (kind === "plugin") {
    if (files.some(f=>/\.rbxmx$/i.test(f.path))) return {ok:true,format:"Roblox RBXMX"};
    for (const file of textual.filter(f=>/(?:^|\/)plugin\.json$/i.test(f.path))) {
      const value = jsonOrYaml(file);
      if (object(value) && nonempty(value.name) && nonempty(value.version)) return {ok:true,format:"Plugin manifest"};
    }
  } else if (kind === "asset") {
    if (files.some(f=>assetFormat(f) || validSvg(f) || /\.rbxmx$/i.test(f.path))) return {ok:true,format:"Asset"};
  } else if (kind === "vault" || kind === "diretriz" || kind === "template") {
    if (textual.some(f=>/\.md$/i.test(f.path) && (/^\s*#{1,6}\s+\S/m.test(f.content) || frontmatter(f.content))))
      return {ok:true,format:"Markdown"};
    if (kind === "template" && textual.some(f=>/\.json$/i.test(f.path) && object(jsonOrYaml(f))))
      return {ok:true,format:"JSON template"};
  } else if (kind === "script" && textual.some(f=>/\.(?:lua|luau|py|js|ts|sh|ps1)$/i.test(f.path) &&
    /(?:^|\n)\s*(?:#!|--|#|local\b|return\b|import\b|from\b|function\b|export\b|const\b|def\b|\$)/.test(f.content)))
    return {ok:true,format:"Script source"};
  return {ok:false,reason:"Cabeçalho ou estrutura incompatível com o tipo selecionado."};
}

/** Recognized asset containers still require antivirus scanning before publication. */
export function publicationStaticAudit(kind: PublicationKind, files: PackageFile[]): Audit {
  const binaryAssets = files.filter(f=>Boolean(assetFormat(f)));
  const remaining = files.filter(f=>!binaryAssets.includes(f));
  if (remaining.length) return auditCapability(remaining);
  return {status:"no-static-indicators",findings:[],disclaimer:"Cabeçalhos de mídia verificados. A análise de assinaturas antivírus continua obrigatória.",llmInstruction:"Revise a origem e o resultado antivírus antes de usar."};
}
export function endpointFile(url: string): PackageFile {
  if (!publicEndpoint(url)) throw new Error("INVALID_MCP_ENDPOINT");
  return {path:"mcp.json",content:JSON.stringify({mcpServers:{server:{type:"http",url}}},null,2)};
}
