"use strict";

const fs = require("node:fs/promises");
const { constants } = require("node:fs");
const path = require("node:path");
const https = require("node:https");
const { createHash, randomUUID } = require("node:crypto");

const OFFICIAL_ORIGIN = "https://roforge.vercel.app";
const SYNC_ROOT = "Roforge Sync";
const DOOM_MOUNT = "24 Catalogo/Cofres integrados";
const MANIFEST_PATH = "/api/v3/resource-sync";
const FILE_PATH = MANIFEST_PATH + "/file";
const LIMIT = Object.freeze({
  filesPerPage: 100, pages: 20, fileBytes: 512000,
  manifestBytes: 512 * 1024, textBytes: 20000000,
  stageBytes: 20000000, timeoutMs: 15000, maxPathBytes: 480
});
const own = (o, k) => Object.hasOwn(o, k);
const record = (x) => typeof x === "object" && x !== null && !Array.isArray(x);
const hash = (data) => createHash("sha256").update(data).digest("hex");
const DIGEST = /^[a-f0-9]{64}$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const unsafeControl = /[\x00-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/u;
const deviceName = /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/iu;
const agentInstruction = /^(?:agents?|skills?|claude|gemini|codex|copilot-instructions|cursor-rules)\.md$/iu;
const reservedDirectory = /^(?:\.?(?:obsidian|git|codex|claude|gemini|cursor|github)|skills|agents|plugins|templates|templater)$/iu;
const stop = (signal) => { if (signal?.aborted) throw new Error("Sincronização cancelada."); };
function fail(code) { throw new Error(code); }
function validSlug(s) { return typeof s === "string" && s.length <= 90 && SLUG.test(s); }
function selector(x) {
  if (!record(x) || !["skill", "vault"].includes(x.kind) || !validSlug(x.slug)) fail("Recurso inválido.");
  return { kind: x.kind, slug: x.slug };
}
function subscriptionMode(settings, id, enabled, folder) {
  const current = settings.subscriptions.find((r) => r.kind === id.kind && r.slug === id.slug);
  if (current) {
    if (folder !== undefined && folder !== current.folder) fail("Esta inscrição já está vinculada a outro destino local.");
    current.enabled = enabled;
    return current;
  }
  if (!enabled) return null;
  const row = { ...selector(id), folder, withoutBase: "review", enabled: true };
  settings.subscriptions.push(row);
  return row;
}
function decodeAction(x) {
  if (!record(x) || Object.keys(x).some((k) => !["action", "kind", "slug", "op"].includes(k)) ||
      !own(x, "kind") || !own(x, "slug") || !own(x, "op") ||
      (own(x, "action") && x.action !== "roforge-sync") || !["enable", "disable"].includes(x.op)) {
    fail("Link de sincronização inválido.");
  }
  return { ...selector(x), action: x.op };
}
function validateOrigin(raw) {
  if (raw !== OFFICIAL_ORIGIN) fail("Origem Roforge não autorizada.");
  return raw;
}
function sanitizePath(raw, isDirectory = false) {
  if (typeof raw !== "string" || raw.length === 0 || Buffer.byteLength(raw) > LIMIT.maxPathBytes ||
      raw.normalize("NFC") !== raw || /[\\:%?*"< >|#]/u.test(raw.replaceAll(" ", "")) || unsafeControl.test(raw)) {
    fail("Caminho de sincronização inválido.");
  }
  const parts = raw.split("/");
  if (parts.length > 12) fail("Caminho de sincronização profundo demais.");
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i], normalized = p.normalize("NFKC");
    if (p === "" || p.trim() !== p || p.startsWith(".") || p.endsWith(".") || Buffer.byteLength(p) > 180 ||
        /[\\/:?*"< >|#%]/u.test(normalized.replaceAll(" ", "")) ||
        unsafeControl.test(normalized) || normalized.startsWith(".") || normalized.endsWith(".") ||
        deviceName.test(normalized) || ((isDirectory || i < parts.length - 1) && reservedDirectory.test(normalized))) {
      fail("Caminho de sincronização fora do padrão permitido.");
    }
  }
  if (!isDirectory && !/\.(?:md|txt)$/iu.test(parts.at(-1))) fail("A sincronização só aceita .md ou .txt.");
  return parts;
}
const folded = (v) => v.normalize("NFKC").toLowerCase().replaceAll("ß", "ss").replaceAll("ς", "σ");
function canonicalDownload(target, file) {
  const { kind, slug } = selector(target);
  sanitizePath(file);
  return FILE_PATH + "?kind=" + kind + "&slug=" + encodeURIComponent(slug) + "&path=" + encodeURIComponent(file);
}
function allowedDoomRoot(target) {
  return target.kind === "vault" && target.slug === "doom" && target.folder === "." && target.doomRootApproved === true;
}
function managedPaths(target, raw) {
  const { kind, slug } = selector(target);
  const parts = sanitizePath(raw);
  if (agentInstruction.test(parts.at(-1).normalize("NFKC"))) {
    parts[parts.length - 1] = parts.at(-1).slice(0, -3) + ".referencia.md";
  }
  if (allowedDoomRoot(target)) {
    if (parts.length < 4 || parts.slice(0, 2).join("/") !== DOOM_MOUNT || !validSlug(parts[2])) {
      fail("A raiz do Doom só recebe notas das coleções integradas.");
    }
    return { primary: parts };
  }
  const directory = kind === "vault" && target.folder ?
    sanitizePath(target.folder, true) : [SYNC_ROOT, kind, slug];
  if (kind === "vault" && target.folder && folded(directory[0]) === folded(SYNC_ROOT)) {
    fail("Use o destino isolado padrão ou uma pasta local separada.");
  }
  return { primary: [...directory, ...parts] };
}
function validText(data) {
  let value;
  try { value = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(data); }
  catch { fail("O recurso não é UTF-8 válido."); }
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(value)) fail("O arquivo não é texto válido.");
  return value;
}
function integer(n, min, max) { return Number.isInteger(n) && n >= min && n <= max; }
function validatePage(input, target, page, snapshot) {
  if (!record(input) || input.schemaVersion !== 1 || !record(input.resource) ||
      input.resource.kind !== target.kind || input.resource.slug !== target.slug ||
      typeof input.resource.title !== "string" || !input.resource.title.trim() ||
      input.resource.title.length > 200 || unsafeControl.test(input.resource.title) ||
      typeof input.revision !== "string" || !DIGEST.test(input.revision) ||
      input.page !== page || !integer(input.totalPages, 1, LIMIT.pages) || page > input.totalPages ||
      !Array.isArray(input.files) || input.files.length > LIMIT.filesPerPage) fail("Manifesto de sincronização inválido.");
  if (snapshot && (input.revision !== snapshot.revision || input.totalPages !== snapshot.totalPages ||
      input.resource.title !== snapshot.resource.title)) fail("O catálogo mudou durante a checagem. Tente novamente.");
  const files = input.files.map((x) => {
    if (!record(x) || !integer(x.bytes, 0, LIMIT.fileBytes) || typeof x.sha256 !== "string" || !DIGEST.test(x.sha256)) {
      fail("Arquivo de manifesto inválido.");
    }
    const validatedUrl = canonicalDownload(target, x.path);
    if (x.url !== validatedUrl) fail("URL de texto não é a rota canônica do recurso.");
    return { path: x.path, url: validatedUrl, bytes: x.bytes, sha256: x.sha256, dest: managedPaths(target, x.path) };
  });
  return { revision: input.revision, resource: { ...selector(target), title: input.resource.title },
    totalPages: input.totalPages, files };
}
function requestOnce(origin, relative, type, max, signal) {
  stop(signal);
  const url = new URL(relative, validateOrigin(origin));
  if (url.origin !== origin || ![MANIFEST_PATH, FILE_PATH].includes(url.pathname) ||
      url.hash || url.username || url.password || !relative.startsWith(url.pathname + "?")) {
    fail("URL fora da origem Roforge.");
  }
  return new Promise((resolve, reject) => {
    const request = https.get(url, {
      signal, headers: { Accept: type === "json" ? "application/json" : "text/markdown, text/plain",
        "Accept-Encoding": "identity" },
    }, (res) => {
      const mime = String(res.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
      const length = res.headers["content-length"];
      const encoding = res.headers["content-encoding"];
      if (res.statusCode === 429) {
        const value = String(res.headers["retry-after"] ?? "");
        const retry = /^\d{1,2}$/u.test(value) ? Math.min(60, Math.max(2, Number(value))) : 60;
        reject(Object.assign(new Error("Limite Roforge atingido."), { retrySeconds: retry }));
        res.destroy(); return;
      }
      if (res.statusCode !== 200 || (encoding && encoding !== "identity") ||
          (length !== undefined && (!/^\d+$/u.test(length) || Number(length) > max)) ||
          !(type === "json" ? mime === "application/json" : ["text/plain", "text/markdown"].includes(mime))) {
        reject(new Error("Resposta Roforge inválida ou indisponível.")); res.destroy(); return;
      }
      const chunks = []; let bytes = 0;
      res.on("data", (chunk) => {
        bytes += chunk.length;
        if (bytes > max) {
          reject(new Error("Resposta Roforge excedeu o limite.")); res.destroy(); return;
        }
        chunks.push(chunk);
      });
      res.once("end", () => resolve(Buffer.concat(chunks, bytes)));
      res.once("error", reject);
      res.once("aborted", () => reject(new Error("Leitura Roforge interrompida.")));
    });
    const timer = setTimeout(() => request.destroy(new Error("Roforge demorou para responder.")), LIMIT.timeoutMs);
    request.once("close", () => clearTimeout(timer));
    request.once("error", reject);
  });
}
async function requestBytes(origin, relative, type, max, signal) {
  for (let attempt = 0; ; attempt++) {
    try { return await requestOnce(origin, relative, type, max, signal); }
    catch (err) {
      stop(signal);
      if (!err.retrySeconds || attempt >= 2) throw err;
      await require("node:timers/promises").setTimeout(err.retrySeconds * 1000, undefined, { signal });
    }
  }
}
function docPrefix(target, page) {
  return MANIFEST_PATH + "?kind=" + target.kind + "&slug=" + encodeURIComponent(target.slug) + "&page=" + page;
}
async function loadSnapshot(origin, target, get, signal) {
  const content = [];
  let state, totalBytes = 0;
  const files = new Set(), parentDirs = new Set();
  for (let page = 1; page <= (state?.totalPages ?? 1); page++) {
    stop(signal);
    const raw = await get(origin, docPrefix(target, page), "json", LIMIT.manifestBytes, signal);
    if (!Buffer.isBuffer(raw) || raw.length > LIMIT.manifestBytes) fail("Manifesto excedeu o limite.");
    let parsed;
    try { parsed = JSON.parse(validText(raw)); }
    catch { fail("O manifesto não é JSON UTF-8 válido."); }
    const current = validatePage(parsed, target, page, state);
    state ??= current;
    for (const file of current.files) {
      const local = folded(file.dest.primary.join("/"));
      const parents = local.split("/").slice(0, -1).map((_, i, p) => p.slice(0, i + 1).join("/"));
      if (files.has(local) || parentDirs.has(local) || parents.some((p) => files.has(p))) {
        fail("Manifesto contém caminhos locais em colisão.");
      }
      files.add(local);
      for (const p of parents) parentDirs.add(p);
      totalBytes += file.bytes;
      if (totalBytes > LIMIT.textBytes) fail("O recurso excede o volume de texto suportado.");
      content.push(file);
    }
  }
  return { ...state, files: content };
}

const missing = (error) => error?.code === "ENOENT";
const exists = (error) => error?.code === "EEXIST";
const READ = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0);
const maxExistingNoteBytes = 4 * 1024 * 1024;

async function createDiskStore(root, processLocal) {
  const base = await fs.realpath(root);
  const validLocal = (parts) => {
    if (!Array.isArray(parts) || parts.length < 2) fail("Caminho de escrita inválido.");
    for (const item of parts) {
      if (item === "." || item === ".." || !item || /[\\/\0]/u.test(item)) fail("Caminho de escrita inválido.");
    }
    const absolute = path.resolve(base, ...parts);
    const rel = path.relative(base, absolute);
    if (!rel || rel === ".." || rel.startsWith(".." + path.sep) || path.isAbsolute(rel)) fail("Caminho fora do cofre.");
  };
  async function safeParents(parts, create, signal) {
    stop(signal);
    let parent = base;
    for (const p of parts) {
      const next = path.join(parent, p); let stat;
      try { stat = await fs.lstat(next); }
      catch (err) {
        if (!missing(err)) throw err;
        if (!create) return null;
        stop(signal);
        try { await fs.mkdir(next, { mode: 0o700 }); }
        catch (mkdirError) { if (!exists(mkdirError)) throw mkdirError; }
        stat = await fs.lstat(next);
      }
      if (!stat.isDirectory() || stat.isSymbolicLink()) fail("Uma pasta do destino não é um diretório local normal.");
      if (!await fs.realpath(next).then((real) => path.relative(next, real) === "")) fail("Pasta com redirecionamento recusada.");
      parent = next;
    }
    return parent;
  }
  async function assertDestination(folder, signal) {
    const dirs = sanitizePath(folder, true);
    if (folded(dirs[0]) === folded(SYNC_ROOT)) fail("Selecione a pasta local do Vault já extraído.");
    if (!await safeParents(dirs, false, signal)) fail("O destino Vault precisa ser uma pasta local existente.");
  }
  async function inspect(parts, desiredBytes, signal) {
    stop(signal); validLocal(parts);
    const parent = await safeParents(parts.slice(0, -1), false, signal);
    if (!parent) return null;
    const target = path.join(parent, parts.at(-1));
    let stat;
    try { stat = await fs.lstat(target); }
    catch (err) { if (missing(err)) return null; throw err; }
    if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1) fail("Destino existente não é uma nota isolada.");
    if (stat.size > maxExistingNoteBytes || (desiredBytes !== undefined && stat.size !== desiredBytes)) {
      return { size: stat.size, data: null };
    }
    const file = await fs.open(target, READ);
    try {
      const opened = await file.stat();
      if (!opened.isFile() || opened.nlink !== 1 || opened.ino !== stat.ino || opened.dev !== stat.dev) {
        fail("A nota mudou durante a verificação; confira outra vez.");
      }
      const buf = Buffer.alloc(opened.size + 1);
      let used = 0;
      while (used < buf.length) {
        stop(signal);
        const r = await file.read(buf, used, buf.length - used, used);
        if (!r.bytesRead) break;
        used += r.bytesRead;
      }
      if (used !== opened.size) fail("A nota mudou de tamanho durante a verificação.");
      return { size: used, data: buf.subarray(0, used) };
    } finally { await file.close(); }
  }
  async function create(parts, bytes, signal) {
    stop(signal); validLocal(parts);
    const parent = await safeParents(parts.slice(0, -1), true, signal);
    const target = path.join(parent, parts.at(-1));
    const tmp = path.join(parent, ".roforge-" + randomUUID() + ".tmp");
    const handle = await fs.open(tmp, "wx", 0o600);
    try {
      try { await handle.writeFile(bytes); await handle.sync(); }
      finally { await handle.close(); }
      stop(signal);
      await safeParents(parts.slice(0, -1), false, signal);
      // Uma ligação exclusiva no mesmo diretório torna visível apenas o arquivo inteiro.
      try { await fs.link(tmp, target); return true; }
      catch (err) { if (exists(err)) return false; throw err; }
    } finally { await fs.unlink(tmp).catch((err) => { if (!missing(err)) throw err; }); }
  }
  async function update(parts, mutate, signal) {
    const read = await inspect(parts, undefined, signal);
    if (!read?.data) fail("Nota local indisponível para a atualização conservadora.");
    const before = validText(read.data);
    if (!Buffer.from(before).equals(read.data)) fail("Não foi possível preservar bytes locais.");
    stop(signal);
    if (!mutate(before).changed) return false;
    if (typeof processLocal !== "function") fail("Atualização atômica do Obsidian indisponível.");
    let changed = false;
    await processLocal(parts.join("/"), (current) => {
      stop(signal);
      if (typeof current !== "string" || Buffer.byteLength(current) > maxExistingNoteBytes) fail("Nota local maior que o limite de edição.");
      if (!Buffer.from(current, "utf8").equals(read.data)) {
        fail("A nota mudou desde a leitura ou a codificação não pode ser preservada; rechecagem necessária.");
      }
      const result = mutate(current);
      changed = result.changed;
      return result.text;
    });
    return changed;
  }
  return { inspect, create, update, assertDestination };
}

const normalizedBlock = (s) => s.replace(/\r\n/gu, "\n").trimEnd();
function parseMarkdown(text) {
  const lines = [...text.matchAll(/[^\n]*\n|[^\n]+$/gu)];
  const sections = [{ key: "$root", heading: "", end: text.length, blocks: [] }];
  let section = sections[0], block = [], fence = null, comment = false, front = false;
  const fenceLiner = new RegExp("^ {0,3}(" + String.fromCharCode(96) + "{3,}|~{3,})(.*)$", "u");
  function flush() {
    if (block.length) {
      const txt = block.join("").replace(/(?:\r?\n)+$/u, "");
      if (txt.trim()) section.blocks.push(txt);
    }
    block = [];
  }
  for (const item of lines) {
    const original = item[0];
    const line = original.replace(/\r?\n$/u, "");
    const row = item.index === 0 ? line.replace(/^\uFEFF/u, "") : line;
    if (item.index === 0 && /^\uFEFF?---\s*$/u.test(row)) { front = true; continue; }
    if (front) { if (/^(?:---|\.\.\.)\s*$/u.test(row)) front = false; continue; }
    const track = row.match(fenceLiner);
    if (fence) {
      block.push(original);
      if (track && track[1][0] === fence[0] && track[1].length >= fence.length && !track[2].trim()) {
        fence = null; flush();
      }
      continue;
    }
    if (comment || /^\s*<!--/u.test(row)) {
      comment = !row.includes("-->");
      flush();
      continue;
    }
    if (track) { flush(); fence = track[1]; block.push(original); continue; }
    const heading = row.match(/^ {0,3}(#{1,6})[ \t]+(.+?)\s*$/u);
    if (heading) {
      flush(); section.end = item.index;
      const title = heading[2].replace(/[ \t]+#+[ \t]*$/u, "").trim();
      section = { key: heading[1] + " " + folded(title.replace(/\s+/gu, " ")), heading: row, end: text.length, blocks: [] };
      sections.push(section);
    } else if (!row.trim()) flush();
    else block.push(original);
  }
  flush();
  return { sections, unsafeTail: Boolean(fence || comment || front) };
}
function updateNote(base, local, remote, remoteHash, mode) {
  if (hash(Buffer.from(local)) === remoteHash) return { text: local, changed: false, resolved: true };
  if (base === null && mode !== "append") return { text: local, changed: false, resolved: false };
  const launch = parseMarkdown(local);
  if (launch.unsafeTail) return { text: local, changed: false, resolved: false };
  const upstream = parseMarkdown(remote);
  if (upstream.unsafeTail) return { text: local, changed: false, resolved: false };
  const eol = /\r\n/u.test(local) && !/(?<!\r)\n/u.test(local) ? "\r\n" : "\n";
  const wrap = (label, content, digest) =>
    eol.repeat(2) + "<!-- roforge-sync:" + digest + " -->" + eol.repeat(2) +
    "> " + label + eol.repeat(2) + content.replace(/\r?\n/gu, eol) + eol.repeat(2);
  if (base === null) {
    const mark = "roforge-sync:" + remoteHash;
    if (local.includes(mark)) return { text: local, changed: false, resolved: true };
    return { text: local + wrap("Revisão Roforge inteira. A cópia local anterior foi preservada.", remote, remoteHash), changed: true, resolved: true };
  }
  const old = parseMarkdown(base);
  if (old.unsafeTail) return { text: local, changed: false, resolved: false };
  const seen = new Set([...old.sections, ...launch.sections].flatMap((x) => x.blocks.map(normalizedBlock)));
  const inserts = new Map();
  for (const src of upstream.sections) {
    const fresh = [];
    for (const b of src.blocks) {
      const key = normalizedBlock(b);
      if (!seen.has(key)) { seen.add(key); fresh.push(b); }
    }
    if (!fresh.length) continue;
    const matches = (sections) => sections.filter((s) => s.key === src.key);
    const before = matches(old.sections), after = matches(upstream.sections), here = matches(launch.sections);
    const unique = before.length === 1 && after.length === 1 && here.length === 1;
    const where = unique ? here[0].end : local.length;
    const body = (unique || !src.heading ? "" : src.heading + "\n\n") + fresh.join("\n\n");
    const digest = hash(Buffer.from(src.key + "\0" + body));
    if (local.includes("roforge-sync:" + digest)) continue;
    const label = unique ? "Acréscimo ou correção Roforge. O texto local anterior foi preservado." :
      "Acréscimo ou correção Roforge anexado. Seção não identificada de forma única.";
    inserts.set(where, (inserts.get(where) ?? "") + wrap(label, body, digest));
  }
  if (!inserts.size) return { text: local, changed: false, resolved: true };
  let from = 0, text = "";
  for (const offset of [...inserts.keys()].sort((a, b) => a - b)) {
    text += local.slice(from, offset) + inserts.get(offset); from = offset;
  }
  return { text: text + local.slice(from), changed: true, resolved: true };
}

async function sync(opts) {
  if (!opts?.enabled) return { skipped: true };
  const { signal, store, receipts = {}, request = requestBytes } = opts;
  const origin = validateOrigin(opts.origin);
  const input = opts.target;
  const target = { ...selector(input), folder: input.folder, doomRootApproved: input.doomRootApproved === true };
  if (target.kind === "vault") {
    if (!target.folder) fail("Escolha a pasta local do Vault antes de sincronizar.");
    if (!allowedDoomRoot(target)) await store.assertDestination(target.folder, signal);
  }
  const selected = opts.restorePath;
  if (selected !== undefined) sanitizePath(selected);
  const snapshot = await loadSnapshot(origin, target, request, signal);
  const result = { added: 0, appended: 0, unchanged: 0, pending: 0, unavailable: 0,
    missing: 0, newTombstones: 0, restored: 0, revision: snapshot.revision };
  const staged = [];
  const tombstone = (key) => {
    const row = own(receipts, key) && record(receipts[key]) ? receipts[key] : {};
    if (!row.tombstone) {
      receipts[key] = { ...row, tombstone: "pending", asked: false };
      result.newTombstones++;
    }
  };
  const files = selected === undefined ? snapshot.files : snapshot.files.filter((v) => v.path === selected);
  if (selected !== undefined && files.length !== 1) { result.unavailable++; return result; }
  // First identify deletions before any per-file request. This also catches removals while the app was off.
  const plans = [];
  for (const file of files) {
    stop(signal);
    const past = own(receipts, file.path) ? receipts[file.path] : null;
    const local = await store.inspect(file.dest.primary, file.bytes, signal);
    if (selected !== undefined) {
      if (!past?.tombstone || local !== null) { result.unavailable++; return result; }
    } else {
      if (past && local === null) tombstone(file.path);
      const row = own(receipts, file.path) ? receipts[file.path] : null;
      if (row?.tombstone) { result.missing++; continue; }
    }
    plans.push({ file, local });
  }
  for (const { file, local } of plans) {
    stop(signal);
    let bytes = local?.data && hash(local.data) === file.sha256 ? local.data : null;
    if (!bytes) bytes = await request(origin, file.url, "text", file.bytes, signal);
    if (!Buffer.isBuffer(bytes) || bytes.length !== file.bytes || hash(bytes) !== file.sha256) {
      fail("O hash ou o tamanho de uma nota não corresponde ao manifesto. Nenhuma nota foi aplicada nesta checagem.");
    }
    staged.push({ file, bytes, remote: validText(bytes), wasPresent: local !== null });
  }
  for (const { file, bytes, remote, wasPresent } of staged) {
    stop(signal);
    const key = file.path;
    const past = own(receipts, key) ? receipts[key] : null;
    let baseline = past && typeof past.text === "string" &&
      past.text.length <= LIMIT.fileBytes && DIGEST.test(past.sha256) &&
      hash(Buffer.from(past.text)) === past.sha256 ? past.text : null;
    const local = await store.inspect(file.dest.primary, undefined, signal);
    const remember = () => { receipts[key] = { text: remote, sha256: file.sha256 }; };
    if (selected !== undefined) {
      if (!past?.tombstone || local !== null || !await store.create(file.dest.primary, bytes, signal)) {
        result.unavailable++; continue;
      }
      result.restored++; remember(); continue;
    }
    if (past?.tombstone) { result.missing++; continue; }
    if (!local && (past || wasPresent)) { tombstone(key); result.missing++; continue; }
    if (local?.data && hash(local.data) === file.sha256) { result.unchanged++; remember(); continue; }
    if (!local && await store.create(file.dest.primary, bytes, signal)) { result.added++; remember(); continue; }
    if (past?.initialDivergence && past.sha256 === file.sha256 && opts.withoutBase === "append") baseline = null;
    if (baseline !== null && past.sha256 === file.sha256) {
      if (past.initialDivergence) result.pending++;
      else result.unchanged++;
      continue;
    }
    if (baseline === null && opts.withoutBase !== "append") {
      // An observed official baseline does not assert that the local note contained it.
      if (local) receipts[key] = { text: remote, sha256: file.sha256, initialDivergence: true };
      result.pending++; continue;
    }
    let resolved = false;
    try {
      const changed = await store.update(file.dest.primary, (current) => {
        const patch = updateNote(baseline, current, remote, file.sha256, opts.withoutBase);
        resolved = patch.resolved;
        return patch;
      }, signal);
      if (!resolved) { result.pending++; continue; }
      if (changed) result.appended++;
      else result.unchanged++;
      remember();
    } catch {
      stop(signal);
      const after = await store.inspect(file.dest.primary, file.bytes, signal).catch(() => undefined);
      if (after === null && (past || wasPresent)) { tombstone(key); result.missing++; }
      else result.unavailable++;
    }
  }
  return result;
}

module.exports = { OFFICIAL_ORIGIN, SYNC_ROOT, DOOM_MOUNT, LIMIT, selector, validSlug, subscriptionMode, allowedDoomRoot, decodeAction, sanitizePath,
  canonicalDownload, managedPaths, loadSnapshot, requestBytes, createDiskStore, parseMarkdown, updateNote, hash, sync };
