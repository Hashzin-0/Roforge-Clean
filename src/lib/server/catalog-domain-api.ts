import {memberDelivery} from "./asset-member";
import {adminClient} from "./community-phase4-core";
import {downloadOpenModel} from "./open-model-download";
import { NextRequest, NextResponse } from "next/server";
import { lstat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { join, sep, extname, basename } from "node:path";
import { getCatalogIndex, getCatalogEntry, ROFORGE_API_SLUG, roforgeApiMatchesEndpoint, type CatalogKind } from "@/lib/catalog";
import { sketchfabDownloadInfo } from "../objaverse-assets";
import { getAssetIndex, getAssetEntry, getVaultIndex, getVaultEntry } from "@/lib/resource-catalog";
import { getVantaFiles, getVantaArchiveParts } from "@/lib/vault-files";
import { assetCategories, type AssetCategory } from "@/lib/asset-categories";
import { getRateLimitKey } from "./request-guard";
import { checkRateLimit } from "./rate-limit";

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
function fail(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status, headers });
}
function guard(request: NextRequest, area: string) {
  const rate = checkRateLimit("domain:" + area + ":" + getRateLimitKey(request), area==="asset-preview"?360:60, 60_000);
  return rate.allowed ? null : NextResponse.json({ error: { code: "RATE_LIMITED", message: "Limite excedido." } },
    { status: 429, headers: { ...headers, "Retry-After": String(Math.ceil((rate.resetAt - Date.now()) / 1000)) } });
}
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const kinds = new Set<CatalogKind>(["skill", "agent", "mcp", "api"]);
function filters(request: NextRequest, names: string[]) {
  const params = request.nextUrl.searchParams;
  for (const [key] of params) if (!names.includes(key) || params.getAll(key).length !== 1) return null;
  const q = params.get("q")?.trim().toLocaleLowerCase("pt-BR") ?? "";
  if (q.length > 80) return null;
  const page = Number(params.get("page") ?? "1");
  const limit = Number(params.get("limit") ?? "30");
  if (!Number.isInteger(page) || page < 1 || page > 1000000 ||
      !Number.isInteger(limit) || limit < 1 || limit > 100) return null;
  return { params, q, page, limit };
}
function paged<T>(items: T[], page: number, limit: number) {
  return { data: items.slice((page - 1) * limit, page * limit),
    meta: { total: items.length, page, limit, nextPage: page * limit < items.length ? page + 1 : null } };
}
export async function catalogList(request: NextRequest, kind?: string) {
  const denied = guard(request, "catalog");
  if (denied) return denied;
  if (kind && !kinds.has(kind as CatalogKind)) return fail(404, "NOT_FOUND", "Categoria de catálogo desconhecida.");
  const f = filters(request, ["q", "origin", "page", "limit"]);
  if (!f) return fail(400, "INVALID_QUERY", "Filtros inválidos.");
  const origin = f.params.get("origin");
  if (origin && !["own", "external", "partner"].includes(origin)) return fail(400, "INVALID_ORIGIN", "Origem inválida.");
  const endpointMatch=(!kind||kind==="api")&&f.q&&await roforgeApiMatchesEndpoint(f.q);
  const items = (await getCatalogIndex(kind as CatalogKind | undefined)).filter(item =>
    (!origin || item.origin === origin) && (!f.q ||
      [item.title, item.description, item.author, ...item.tags].join(" ").toLocaleLowerCase("pt-BR").includes(f.q)||
      (endpointMatch&&item.kind==="api"&&item.slug===ROFORGE_API_SLUG)));
  return NextResponse.json(paged(items, f.page, f.limit), { headers });
}
export async function catalogDetail(request: NextRequest, kind: string, entrySlug: string) {
  const denied = guard(request, "catalog");
  if (denied) return denied;
  if (!kinds.has(kind as CatalogKind) || !slug.test(entrySlug)) return fail(404, "NOT_FOUND", "Entrada inexistente.");
  const data = await getCatalogEntry(kind as CatalogKind, entrySlug);
  return data ? NextResponse.json({ data }, { headers }) : fail(404, "NOT_FOUND", "Entrada inexistente.");
}
export async function vaultList(request: NextRequest) {
  const denied = guard(request, "vaults");
  if (denied) return denied;
  const f = filters(request, ["q", "page", "limit"]);
  if (!f) return fail(400, "INVALID_QUERY", "Filtros inválidos.");
  const items = (await getVaultIndex()).filter(item =>
    !f.q || [item.title, item.description, item.author].join(" ").toLocaleLowerCase("pt-BR").includes(f.q));
  return NextResponse.json(paged(items, f.page, f.limit), { headers });
}
export async function vaultDetail(request: NextRequest, entrySlug: string) {
  const denied = guard(request, "vaults");
  if (denied) return denied;
  if (!slug.test(entrySlug)) return fail(404, "NOT_FOUND", "Vault inexistente.");
  const item = await getVaultEntry(entrySlug);
  if (!item) return fail(404, "NOT_FOUND", "Vault inexistente.");
  const parts = item.redistribution === "permitted" && item.availability==="available" ? await getVantaArchiveParts(entrySlug) : [];
  return NextResponse.json({ data: { ...item, archiveParts: parts } }, { headers });
}
export async function vaultFiles(request: NextRequest, entrySlug: string) {
  const denied = guard(request, "vault-files");
  if (denied) return denied;
  const f = filters(request, ["q", "page", "limit"]);
  if (!f) return fail(400, "INVALID_QUERY", "Filtros inválidos.");
  if (!slug.test(entrySlug)) return fail(404, "NOT_FOUND", "Vault inexistente.");
  const vault = await getVaultEntry(entrySlug);
  if (!vault || vault.redistribution !== "permitted") return fail(404, "NOT_FOUND", "Arquivos não disponíveis.");
  const entries = (await getVantaFiles(entrySlug)).filter(item => !f.q || item.path.toLocaleLowerCase("pt-BR").includes(f.q));
  return NextResponse.json(paged(entries.map(item => ({
    ...item, downloadUrl: vault.availability==="available" ? "/api/v3/vaults/" + encodeURIComponent(entrySlug) + "/file?path=" + encodeURIComponent(item.path) : undefined
  })), f.page, f.limit), { headers });
}
export async function assetList(request: NextRequest) {
  const denied = guard(request, "assets");
  if (denied) return denied;
  const f = filters(request, ["q", "category", "origin", "page", "limit"]);
  if (!f) return fail(400, "INVALID_QUERY", "Filtros inválidos.");
  const category = f.params.get("category");
  const origin = f.params.get("origin");
  if (category && !assetCategories.some(item => item.slug === category)) return fail(400, "INVALID_CATEGORY", "Categoria inválida.");
  if (origin && !["own", "external", "partner"].includes(origin)) return fail(400, "INVALID_ORIGIN", "Origem inválida.");
  const entries = (await getAssetIndex(category as AssetCategory | undefined)).filter(item =>
    (!origin || item.origin === origin) && (!f.q ||
      [item.title, item.description, item.author, ...item.tags].join(" ").toLocaleLowerCase("pt-BR").includes(f.q)));
  const page=paged(entries,f.page,f.limit);
  return NextResponse.json({...page,data:page.data.map(item => ({
    ...item, apiDownloadUrl: item.availability==="available" && (item.downloadUrl || item.remote?.provider==="sketchfab" || item.remote?.provider==="kim" || item.remote?.provider==="skyrally" || item.remote?.provider==="open-library" || item.remote?.provider==="member" || item.remote?.provider==="ambientcg") ? "/api/v3.5/assets/" + encodeURIComponent(item.slug) + "/download" : undefined,
    apiDownloadParts: item.availability==="available" ? item.downloadParts?.map((part,index)=>({label:part.label,sizeBytes:part.sizeBytes,url:"/api/v3.5/assets/"+encodeURIComponent(item.slug)+"/download?part="+(index+1)})) : undefined
  }))}, { headers });
}
export async function assetDetail(request: NextRequest, entrySlug: string) {
  const denied = guard(request, "assets");
  if (denied) return denied;
  if (!slug.test(entrySlug)) return fail(404, "NOT_FOUND", "Asset inexistente.");
  const item = await getAssetEntry(entrySlug);
  return item ? NextResponse.json({ data: { ...item,
    apiDownloadUrl: item.availability==="available" && (item.downloadUrl || item.remote?.provider==="sketchfab" || item.remote?.provider==="kim" || item.remote?.provider==="skyrally" || item.remote?.provider==="open-library" || item.remote?.provider==="member" || item.remote?.provider==="ambientcg") ? "/api/v3.5/assets/" + encodeURIComponent(item.slug) + "/download" : undefined,
    apiDownloadParts: item.availability==="available" ? item.downloadParts?.map((part,index)=>({label:part.label,sizeBytes:part.sizeBytes,url:"/api/v3.5/assets/"+encodeURIComponent(item.slug)+"/download?part="+(index+1)})) : undefined
  } }, { headers }) : fail(404, "NOT_FOUND", "Asset inexistente.");
}
export function assetCategoryList(request: NextRequest) {
  const denied = guard(request, "assets");
  return denied ?? NextResponse.json({ data: assetCategories, meta: { count: assetCategories.length } }, { headers });
}

async function serveAssetDownload(request: NextRequest, entrySlug: string) {
  const preview=request.nextUrl.searchParams.get("preview")==="1";
  const denied = guard(request, preview?"asset-preview":"asset-download");
  if (denied) return denied;
  if (!slug.test(entrySlug)) return fail(404, "NOT_FOUND", "Asset inexistente.");
  const item = await getAssetEntry(entrySlug);
  if (item && item.availability !== "available") return fail(423, "NOT_RELEASED", "Recurso ainda não lançado.");
  const params = request.nextUrl.searchParams;
  if(item?.remote?.provider==="member"){
    if(params.size && !(preview && params.size===1 && item.previewKind!=="none"))
      return fail(400,"INVALID_PART","Parâmetros de download inválidos.");
    try{
      const data=await memberDelivery(item.remote,preview);
      const ext=preview&&item.previewKind==="model"?"glb":item.format.toLowerCase();
      const types:Record<string,string>={glb:"model/gltf-binary",zip:"application/zip",svg:"image/svg+xml",png:"image/png",mp3:"audio/mpeg",wav:"audio/wav",ogg:"audio/ogg",flac:"audio/flac"};
      return new NextResponse(new Uint8Array(data),{headers:{...headers,
        "Content-Type":types[ext]??"application/octet-stream","Content-Length":String(data.length),
        "Content-Security-Policy":"default-src 'none'; sandbox",
        "Content-Disposition":(preview?"inline":"attachment")+'; filename="'+entrySlug+'.'+ext+'"',
        "Cache-Control":preview?"private, max-age=3600":"private, no-store"}});
    }catch{return fail(502,"SOURCE_UNAVAILABLE","Não foi possível validar o arquivo original.");}
  }
  if ([...params.keys()].some(key => key !== "part") || params.getAll("part").length > 1)
    return fail(400, "INVALID_PART", "Parâmetros de download inválidos.");
  if(item?.remote?.provider==="ambientcg"){
    if(params.has("part"))return fail(400,"INVALID_PART","Parte inexistente.");
    const target=new URL("https://ambientcg.com/get");
    target.searchParams.set("file",item.remote.assetId+"_1K-JPG.zip");
    return NextResponse.redirect(target,{status:307,headers});
  }
  if(item?.remote?.provider==="open-library"){
    if(params.has("part"))return fail(400,"INVALID_PART","Parte inexistente.");
    try {
      const data=await downloadOpenModel(item.remote);
      return new NextResponse(new Uint8Array(data),{headers:{...headers,"Content-Type":"model/gltf-binary",
        "Content-Disposition":'attachment; filename="'+entrySlug+'.glb"',"Content-Length":String(data.length),
        "Content-Security-Policy":"sandbox"}});
    } catch {return fail(502,"SOURCE_UNAVAILABLE","O arquivo original está indisponível ou não corresponde ao catálogo.");}
  }
  if(item?.remote?.provider==="skyrally"){
    if(params.has("part"))return fail(400,"INVALID_PART","Parte inexistente.");
    return NextResponse.redirect(new URL("/assets/files/skyrally/"+item.remote.sha256+".glb",request.url),{status:307,headers});
  }
  if (item?.remote?.provider === "sketchfab" || item?.remote?.provider === "kim") {
    const part=params.get("part");
    if(part!==null&&(!/^[1-9][0-9]*$/.test(part)||!Number.isSafeInteger(Number(part))))return fail(400,"INVALID_PART","Parte inválida.");
    const index=part===null?0:Number(part)-1;
    const target=item.remote.provider==="sketchfab" ? (index===0?sketchfabDownloadInfo(item.remote).mirrorDownload.url:undefined) :
      item.remote.downloads[index]?.url;
    if(!target)return fail(400,"INVALID_PART","Parte inexistente.");
    return NextResponse.redirect(target,{status:307,headers});
  }
  let downloadUrl = item?.downloadUrl;
  const part = params.get("part");
  if (part !== null) {
    if (!item?.downloadParts || !/^[1-9][0-9]*$/.test(part))
      return fail(400, "INVALID_PART", "Parte inexistente.");
    const index = Number(part) - 1;
    if (!Number.isSafeInteger(index) || index < 0 || index >= item.downloadParts.length)
      return fail(400, "INVALID_PART", "Parte inexistente.");
    downloadUrl = item.downloadParts[index].url;
  }
  if (!downloadUrl) return fail(404, "NOT_FOUND", "Arquivo indisponível para download.");
  const base = join(process.cwd(), "public", "assets", "files");
  const relative = downloadUrl.replace(/^\/assets\/files\//, "");
  if (!/^[A-Za-z0-9/_-]+\.[A-Za-z0-9]+$/.test(relative))
    return fail(404, "NOT_FOUND", "Caminho não permitido.");
  const filepath = join(base, relative);
  if (!filepath.startsWith(base + sep)) return fail(404, "NOT_FOUND", "Caminho não permitido.");
  try {
    const stats = await lstat(filepath);
    if (!stats.isFile() || stats.isSymbolicLink()) return fail(404, "NOT_FOUND", "Arquivo não permitido.");
    const expected = item?.downloadParts?.find(file => file.url === downloadUrl)?.sizeBytes ?? item?.sizeBytes;
    if (!stats.size || (expected !== undefined && stats.size !== expected))
      return fail(503, "ASSET_INCOMPLETE", "Arquivo vazio ou incompleto. Tente novamente mais tarde.");
    if (stats.size > 99_000_000) return fail(413, "ASSET_TOO_LARGE", "Arquivo acima do limite.");
    const media: Record<string, string> = {
      ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
      ".webp": "image/webp", ".gif": "image/gif", ".mp4": "video/mp4",
      ".webm": "video/webm", ".mp3": "audio/mpeg", ".wav": "audio/wav",
      ".ogg": "audio/ogg", ".glb": "model/gltf-binary", ".rbxmx": "application/octet-stream",
      ".rbxm": "application/octet-stream", ".zip": "application/zip", ".rar": "application/vnd.rar"
    };
    const stream = Readable.toWeb(createReadStream(filepath)) as unknown as ReadableStream<Uint8Array>;
    return new NextResponse(stream, {
      headers: { "Content-Type": media[extname(filepath).toLowerCase()] ?? "application/octet-stream",
        "Content-Disposition": 'attachment; filename="' + basename(filepath).replace(/[^a-zA-Z0-9._-]/g, "_") + '"',
        "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "sandbox", "Content-Length": String(stats.size) }
    });
  } catch { return fail(404, "NOT_FOUND", "Arquivo indisponível."); }
}


/** Count accepted download requests, including redirects to authorized sources. */
export async function assetDownload(request:NextRequest,entrySlug:string){
 const response=await serveAssetDownload(request,entrySlug);
 if(!request.nextUrl.searchParams.has("preview")&&(response.ok||response.status===307)){
  try{const db=adminClient();if(db)await db.rpc("record_catalog_asset_download",{p_slug:entrySlug});}
  catch{/* Download remains available if analytics is temporarily unavailable. */}
 }
 return response;
}
