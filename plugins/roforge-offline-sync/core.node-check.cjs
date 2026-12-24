"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { OFFICIAL_ORIGIN, DOOM_MOUNT, LIMIT, decodeAction, canonicalDownload, managedPaths,
  createDiskStore, sanitizePath, updateNote, hash, sync, subscriptionMode } = require("./core.cjs");

const SKILL = { kind: "skill", slug: "exemplo" };
const bytes = (s) => Buffer.from(s, "utf8");
const revision = (x) => hash(bytes(x));
const based = (s) => ({ text: s, sha256: hash(bytes(s)) });
const patch = (base, local, remote, mode) => updateNote(base, local, remote, hash(bytes(remote)), mode);
const subtree = (resource, remote) => managedPaths(resource, remote).primary.join("/");
function feed(notes, { resource = SKILL, rev = "v1", provider } = {}) {
  const fileBodies = new Map();
  const list = Object.entries(notes).map(([file, txt]) => {
    const url = canonicalDownload(resource, file), body = bytes(txt);
    fileBodies.set(url, body);
    return { path: file, url, bytes: body.length, sha256: hash(body) };
  });
  const totalPages = Math.max(1, Math.ceil(list.length / LIMIT.filesPerPage)), log = [];
  const get = async (origin, href, type) => {
    assert.equal(origin, OFFICIAL_ORIGIN);
    log.push({ href, type });
    if (type === "text") return fileBodies.get(href);
    const page = +new URL(href, origin).searchParams.get("page");
    const out = { schemaVersion: 1, revision: revision(rev), resource: { kind: resource.kind, slug: resource.slug, title: "Exemplo" }, page, totalPages,
      files: list.slice((page - 1) * LIMIT.filesPerPage, page * LIMIT.filesPerPage) };
    return bytes(JSON.stringify(provider ? provider(out) : out));
  };
  return { get, log };
}
async function disk(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "roforge-offline-test-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const store = await createDiskStore(root, async (relative, change) => {
    const abs = path.join(root, relative);
    const current = await fs.readFile(abs, "utf8");
    const next = change(current);
    if (current !== next) await fs.writeFile(abs, next, "utf8");
  });
  const load = (remote, target = SKILL) => fs.readFile(path.join(root, subtree(target, remote)), "utf8");
  const install = async (remote, text, target = SKILL) => {
    const abs = path.join(root, subtree(target, remote));
    await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, text);
    return abs;
  };
  return { root, store, load, install };
}
const options = (store, request, receipts, extra = {}) => ({ enabled: true, target: SKILL,
  origin: OFFICIAL_ORIGIN, store, request, receipts, ...extra });

test("opt-out: no network, no write, no read", async () => {
  const ret = await sync({ enabled: false, request: () => assert.fail("network") });
  assert.deepEqual(ret, { skipped: true });
});
test("native protocol uses reserved action + op and refuses arbitrary target fields", () => {
  assert.deepEqual(decodeAction({ action: "roforge-sync", kind: "vault", slug: "doom", op: "enable" }),
    { kind: "vault", slug: "doom", action: "enable" });
  for (const extra of [{ action: "enable", op: undefined }, { token: "x" }, { path: "../" }, { origin: "https://other.test" }]) {
    assert.throws(() => decodeAction({ kind: "vault", slug: "doom", op: "enable", ...extra }));
  }
});
test("paths reject traversal, agent folders, Windows aliases and executable data", () => {
  for (const p of ["/x.md", "../x.md", "a/../x.md", "a//x.md", ".obsidian/x.md", "Skills/x.md", "a\\b.md", "a:b.md",
                  "NUL.md", "COM¹.md", "A. /b.md", "a/%2e%2e/x.md", "a\u202Ex.md", "a／b.md", "file.luau", "exec.md.exe"]) {
    assert.throws(() => sanitizePath(p), p);
  }
  assert.deepEqual(sanitizePath("Capítulo 1/Áudio.md"), ["Capítulo 1", "Áudio.md"]);
  assert.match(subtree(SKILL, "SKILL.md"), /Roforge Sync\/skill\/exemplo\/SKILL\.referencia\.md$/u);
  assert.match(subtree(SKILL, "Guia.txt"), /Roforge Sync\/skill\/exemplo\/Guia\.txt$/u);
});
test("Doom root needs a separate choice and stays within exact managed mount", () => {
  const doom = { kind: "vault", slug: "doom", folder: ".", doomRootApproved: true };
  const allowed = DOOM_MOUNT + "/rex/Exemplo.md";
  assert.equal(subtree(doom, allowed), allowed);
  assert.throws(() => subtree(doom, "README.md"));
  assert.throws(() => subtree(doom, "24 Catalogo/Cofres integrados/Exemplo.md"));
  assert.throws(() => subtree({ ...doom, doomRootApproved: false }, allowed));
  assert.throws(() => subtree({ ...doom, slug: "outro" }, allowed));
});
test("same-origin exact download only, and no staging writes on bad hash", async (t) => {
  const d = await disk(t);
  const bad = feed({ "a.md": "# Publicada", "b.md": "Nota" }, { provider: (p) => {
    p.files[1].sha256 = revision("wrong"); return p;
  }});
  await assert.rejects(sync(options(d.store, bad.get, {})), /hash/u);
  assert.deepEqual(await fs.readdir(d.root), []);
  const external = feed({ "a.md": "Nota" }, { provider: (p) => {
    p.files[0].url = "//untrusted.test/f.md"; return p;
  }});
  await assert.rejects(sync(options(d.store, external.get, {})), /canônica/u);
  assert.equal(external.log.filter((x) => x.type === "text").length, 0);
  await assert.rejects(sync(options(d.store, bad.get, {}, { origin: "https://roforge.vercel.app.evil.test" })), /Origem/u);
});
test("snapshot revision is stable across pages, or no text is fetched", async (t) => {
  const d = await disk(t);
  const many = Object.fromEntries(Array.from({ length: 101 }, (_, i) => ["n" + i + ".md", "# Dado\n"]));
  const net = feed(many, { provider: (p) => {
    if (p.page === 2) p.revision = revision("changed"); return p;
  }});
  await assert.rejects(sync(options(d.store, net.get, {})), /durante a checagem/u);
  assert.equal(net.log.filter((x) => x.type === "text").length, 0);
  assert.deepEqual(await fs.readdir(d.root), []);
});
test("duplicate local paths after case and instruction-name mapping are rejected", async (t) => {
  const d = await disk(t);
  for (const names of [["Nota.md", "nota.md"], ["SKILL.md", "SKILL.referencia.md"], ["Um.md", "Um.md/Dois.md"]]) {
    const n = feed(Object.fromEntries(names.map((p) => [p, "Texto"])));
    await assert.rejects(sync(options(d.store, n.get, {})), /colisão/u);
    assert.equal(n.log.filter((x) => x.type === "text").length, 0);
  }
});
test("exclusive first create and replay of matching local hash skips download", async (t) => {
  const d = await disk(t), state = {}, remote = { "SKILL.md": "# Referência\n" };
  let net = feed(remote);
  assert.equal((await sync(options(d.store, net.get, state))).added, 1);
  assert.equal(await d.load("SKILL.md"), remote["SKILL.md"]);
  net = feed(remote);
  assert.equal((await sync(options(d.store, net.get, state))).unchanged, 1);
  assert.equal(net.log.filter((x) => x.type === "text").length, 0);
  assert.equal(await d.store.create(managedPaths(SKILL, "SKILL.md").primary, bytes("don't write")), false);
  assert.equal(await d.load("SKILL.md"), remote["SKILL.md"]);
});
test("multiple versions in the same note preserve edited middle, exact newlines and ordering", () => {
  const base = "# Estação\n\nTexto oficial anterior.\n\n# Próxima\n\nOutro oficial.\n";
  const local = "\uFEFF# Estação\r\n\r\nMinha edição do meio.\r\n\r\n# Próxima\r\n\r\nEu acrescentei.\r\n";
  const remote = "# Estação\n\nTexto oficial corrigido.\n\nDetalhe novo.\n\n# Próxima\n\nOutro oficial.\n";
  const output = patch(base, local, remote);
  assert.equal(output.changed, true);
  assert.match(output.text, /Minha edição.*[\s\S]*Texto oficial corrigido\.[\s\S]*# Próxima/u);
  assert.equal(output.text.replace(/\r\n\r\n<!-- roforge-sync:[a-f0-9]+ -->[\s\S]*?Detalhe novo\.\r\n\r\n/u, ""), local);
  assert.equal(patch(base, output.text, remote).changed, false);
});
test("repeated/removed headings attach to end; headings inside fences are not anchors", () => {
  const baseline = "# X\n\nAnterior.\n\n# Y\n\nOutro.\n";
  const local = "# X\n\nLocal.\n\n# X\n\nLocal dois.\n\n~~~md\n# Y\n~~~\n";
  const remote = "# X\n\nNovo X.\n\n# Y\n\nNovo Y.\n";
  const out = patch(baseline, local, remote);
  assert.ok(out.text.startsWith(local));
  assert.match(out.text, /Novo X\./u); assert.match(out.text, /Novo Y\./u);
  assert.equal(patch(baseline, local + "\n~~~md\n", remote).resolved, false);
  assert.deepEqual(patch(baseline, local, "# X\n\nAnterior.\n"), { text: local, changed: false, resolved: true });
});
test("unknown baseline preserves local bytes, tracks upstream and appends first full review only by choice", async (t) => {
  const d = await disk(t), receipts = {};
  await d.install("Guia.md", "# Meu texto\n\nParágrafo local.");
  const n = feed({ "Guia.md": "# Oficial\n\nTexto X." });
  assert.equal((await sync(options(d.store, n.get, receipts))).pending, 1);
  assert.equal(receipts["Guia.md"].initialDivergence, true);
  assert.equal(await d.load("Guia.md"), "# Meu texto\n\nParágrafo local.");
  assert.equal((await sync(options(d.store, n.get, receipts, { withoutBase: "append" }))).appended, 1);
  const append = await d.load("Guia.md");
  assert.ok(append.startsWith("# Meu texto\n\nParágrafo local."));
  assert.match(append, /Texto X\./u);
  assert.equal((await sync(options(d.store, n.get, receipts))).unchanged, 1);
  assert.equal(await d.load("Guia.md"), append);
});
test("removal observed offline is held on every update and maintenance choice survives pause/reactivation", async (t) => {
  const d = await disk(t), receipts = {}, settings = { subscriptions: [], baselines: { "skill/exemplo": receipts } };
  const target = subscriptionMode(settings, SKILL, true);
  const published = feed({ "Nota.md": "# Oficial" });
  await sync(options(d.store, published.get, receipts, { target }));
  await fs.unlink(path.join(d.root, subtree(SKILL, "Nota.md")));
  const n = feed({ "Nota.md": "# Oficial atualizado" }, { rev: "new" });
  const removal = await sync(options(d.store, n.get, receipts, { target }));
  assert.equal(removal.newTombstones, 1);
  assert.equal(receipts["Nota.md"].tombstone, "pending");
  assert.equal(n.log.filter((x) => x.type === "text").length, 0);
  receipts["Nota.md"].tombstone = "keep";
  subscriptionMode(settings, SKILL, false);
  assert.equal(target.enabled, false);
  assert.equal(settings.baselines["skill/exemplo"]["Nota.md"].tombstone, "keep");
  subscriptionMode(settings, SKILL, true);
  assert.equal(target.enabled, true);
  await sync(options(d.store, n.get, receipts, { target }));
  await assert.rejects(d.load("Nota.md"), { code: "ENOENT" });
  assert.equal(receipts["Nota.md"].tombstone, "keep");
  assert.throws(() => subscriptionMode(settings, SKILL, true, "Outro destino"));
});
test("restoring explicit official copy never writes an occupied destination or other notes", async (t) => {
  const d = await disk(t);
  const receipts = { "A.md": { ...based("old"), tombstone: "pending" }, "B.md": { ...based("old b"), tombstone: "pending" } };
  const n = feed({ "A.md": "New A", "B.md": "New B" });
  await d.install("A.md", "Já reutilizada");
  assert.equal((await sync(options(d.store, n.get, receipts, { restorePath: "A.md" }))).unavailable, 1);
  assert.equal(await d.load("A.md"), "Já reutilizada");
  await fs.unlink(path.join(d.root, subtree(SKILL, "A.md")));
  assert.equal((await sync(options(d.store, n.get, receipts, { restorePath: "A.md" }))).restored, 1);
  assert.equal(await d.load("A.md"), "New A");
  assert.equal(receipts["A.md"].tombstone, undefined);
  assert.equal(receipts["B.md"].tombstone, "pending");
  await assert.rejects(d.load("B.md"), { code: "ENOENT" });
});
test("removal upstream never affects the local file", async (t) => {
  const d = await disk(t), receipts = {};
  await sync(options(d.store, feed({ "Guia.md": "Minha cópia oficial anterior" }).get, receipts));
  await sync(options(d.store, feed({}, { rev: "withdrawn" }).get, receipts));
  assert.equal(await d.load("Guia.md"), "Minha cópia oficial anterior");
  assert.ok(receipts["Guia.md"].sha256);
});
test("local symlink is refused before writing at destination", async (t) => {
  if (process.platform === "win32") return t.skip("Test runner needs privilege to create a Windows symlink.");
  const d = await disk(t);
  const other = await fs.mkdtemp(path.join(os.tmpdir(), "roforge-outside-test-"));
  t.after(() => fs.rm(other, { recursive: true, force: true }));
  await fs.symlink(other, path.join(d.root, "Roforge Sync"), "dir");
  await assert.rejects(sync(options(d.store, feed({ "a.md": "texto" }).get, {})), /diretório/u);
  assert.deepEqual(await fs.readdir(other), []);
});

test("local deletion between download and application also tombstones the known path", async (t) => {
  const d = await disk(t);
  const receipts = {};
  const abs = await d.install("Nota.md", "first");
  const n = feed({ "Nota.md": "second" });
  const request = async (...args) => {
    if (args[2] === "text") await fs.unlink(abs);
    return n.get(...args);
  };
  const result = await sync(options(d.store, request, receipts));
  assert.equal(result.newTombstones, 1);
  assert.equal(receipts["Nota.md"].tombstone, "pending");
  await assert.rejects(d.load("Nota.md"), { code: "ENOENT" });
});
test("kept tombstone is durable after serialization and explicit restore reverses only that row", async (t) => {
  const d = await disk(t);
  const r = JSON.parse(JSON.stringify({ "A.md": { ...based("old"), tombstone: "keep", asked: true } }));
  const n = feed({ "A.md": "Última versão oficial" });
  const opts = options(d.store, n.get, r);
  assert.equal((await sync(opts)).missing, 1);
  assert.equal(r["A.md"].tombstone, "keep");
  assert.equal(n.log.filter((row) => row.type === "text").length, 0);
  assert.equal((await sync({ ...opts, restorePath: "A.md" })).restored, 1);
  assert.equal(r["A.md"].tombstone, undefined);
  assert.equal(await d.load("A.md"), "Última versão oficial");
});
test("mismatched hash or binary-looking bytes never become a note", async (t) => {
  const d = await disk(t);
  const invalid = feed({ "A.txt": "\x00Not a note at all" });
  await assert.rejects(sync(options(d.store, invalid.get, {})), /não é texto válido/u);
  assert.deepEqual(await fs.readdir(d.root), []);
});
