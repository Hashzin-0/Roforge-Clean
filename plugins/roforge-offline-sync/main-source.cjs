"use strict";
const { Plugin, PluginSettingTab, Modal, Notice, Setting, TFile, TFolder, FileSystemAdapter, Platform } = require("obsidian");
const { gzipSync, gunzipSync } = require("node:zlib");
const { OFFICIAL_ORIGIN, DOOM_MOUNT, validSlug, decodeAction, selector, subscriptionMode, allowedDoomRoot, sanitizePath, managedPaths, createDiskStore, sync } = require("./core.cjs");
const INTERVAL = 30 * 60 * 1000;
const MAX_SUBSCRIPTIONS = 8;
const MAX_BASELINE = 32 * 1024 * 1024;

const keyOf = (x) => x.kind + "/" + x.slug;
function readSettings(saved) {
  const raw = saved && typeof saved === "object" ? saved : {};
  const seen = new Set(), subscriptions = [], baselines = Object.create(null);
  for (const row of Array.isArray(raw.subscriptions) ? raw.subscriptions.slice(0, MAX_SUBSCRIPTIONS) : []) {
    try {
      const id = selector(row);
      const rootOkay = allowedDoomRoot(row);
      const folder = id.kind === "vault" ? (rootOkay ? "." : sanitizePath(row.folder, true).join("/")) : undefined;
      const key = keyOf(id);
      if (seen.has(key)) continue;
      seen.add(key);
      subscriptions.push({ ...id, folder, doomRootApproved: rootOkay, enabled: row.enabled !== false, withoutBase: row.withoutBase === "append" ? "append" : "review" });
      const blob = raw.baselines?.[key];
      if (typeof blob === "string" && blob.length <= MAX_BASELINE && /^[A-Za-z0-9+/]+=*$/u.test(blob)) baselines[key] = blob;
    } catch { /* Invalid local settings are not a subscription. */ }
  }
  return { enabled: raw.enabled === true, automatic: raw.automatic === true,
    subscriptions, baselines };
}
function decodeReceipts(blob) {
  if (!blob) return Object.create(null);
  try {
    const json = JSON.parse(gunzipSync(Buffer.from(blob, "base64"), { maxOutputLength: MAX_BASELINE }).toString("utf8"));
    if (!json || typeof json !== "object" || Array.isArray(json)) return Object.create(null);
    return Object.assign(Object.create(null), json);
  } catch { return Object.create(null); }
}
function encodeReceipts(rows) {
  const bytes = Buffer.from(JSON.stringify(rows));
  if (bytes.length > MAX_BASELINE) throw new Error("O limite local de histórico foi alcançado.");
  return gzipSync(bytes).toString("base64");
}

class Consent extends Modal {
  constructor(plugin, target, action) {
    super(plugin.app); this.plugin = plugin; this.target = target; this.action = action;
  }
  onOpen() {
    const node = this.contentEl;
    node.empty();
    const enabling = this.action === "enable";
    node.createEl("h2", { text: enabling ? "Ativar inscrição do Roforge?" : "Desativar inscrição do Roforge?" });
    node.createEl("p", { text: keyOf(this.target) });
    node.createEl("p", { text: enabling ?
      "A inscrição autoriza buscar notas públicas da origem oficial. Nenhum código é instalado. Suas edições são preservadas, e a sincronização geral continua sob seu controle." :
      "A checagem será interrompida. Suas notas, o destino e o registro das remoções permanecem, mesmo se você reativar depois." });
    const previous = this.plugin.settings.subscriptions.find((x) => keyOf(x) === keyOf(this.target));
    let folder = previous?.folder ?? "";
    let allowRoot = previous?.doomRootApproved === true;
    if (enabling && previous?.folder) node.createEl("p", { text: "Destino já escolhido: " + previous.folder });
    if (enabling && this.target.kind === "vault" && !previous) {
      new Setting(node).setName("Pasta local existente no cofre aberto")
        .setDesc("Informe uma subpasta local existente, por exemplo Doom. O Doom aberto como cofre pode usar a opção restrita abaixo.")
        .addText((control) => control.setPlaceholder("Doom").onChange((value) => { folder = value; }));
      if (this.target.slug === "doom") {
        new Setting(node).setName("Este cofre aberto é a minha cópia do Doom")
          .setDesc("Autoriza gravação apenas em " + DOOM_MOUNT + ", relativo a esta cópia. Deixe desligado para usar uma subpasta.")
          .addToggle((v) => v.onChange((value) => { allowRoot = value; }));
      }
    }
    new Setting(node)
      .addButton((b) => b.setButtonText("Cancelar").onClick(() => this.close()))
      .addButton((b) => b.setButtonText(enabling ? "Autorizar inscrição" : "Desativar inscrição").setCta().onClick(async () => {
        try {
          if (enabling) await this.plugin.subscribe(this.target, allowRoot ? "." : folder, allowRoot);
          else await this.plugin.remove(this.target);
          this.close();
        } catch (err) { new Notice(err.message); }
      }));
  }
  onClose() { this.contentEl.empty(); }
}

class RemovalReview extends Modal {
  constructor(plugin) { super(plugin.app); this.plugin = plugin; }
  onOpen() {
    const p = this.plugin, node = this.contentEl;
    node.empty();
    node.createEl("h2", { text: "Notas removidas ou movidas" });
    node.createEl("p", { text: "Nenhuma nota será recriada sem sua confirmação. Restaurar traz a versão oficial, não edições removidas do seu cofre." });
    const rows = p.removals();
    if (!rows.length) node.createEl("p", { text: "Nenhuma remoção rastreada." });
    for (const row of rows) {
      new Setting(node).setName(row.path)
        .setDesc(keyOf(row.sub) + (row.sub.enabled ? "" : " · inscrição pausada") + (row.status === "keep" ? " · mantida removida" : " · decisão pendente"))
        .addButton((b) => b.setButtonText("Restaurar versão oficial").setDisabled(!row.sub.enabled).onClick(async () => {
          const didRestore = await p.restore(row.sub, row.path);
          if (didRestore) this.onOpen();
        }))
        .addButton((b) => b.setButtonText("Manter removida").setDisabled(row.status === "keep").onClick(async () => {
          await p.keepRemoved(row.sub, row.path);
          this.onOpen();
        }));
    }
    new Setting(node).addButton((b) => b.setButtonText("Decidir depois").onClick(() => this.close()));
  }
  onClose() { this.contentEl.empty(); this.plugin.review = null; }
}

class SyncSettings extends PluginSettingTab {
  constructor(plugin) { super(plugin.app, plugin); this.plugin = plugin; }
  display() {
    const p = this.plugin, el = this.containerEl;
    el.empty();
    el.createEl("h2", { text: "Roforge Offline Sync" });
    el.createEl("p", { text: "Somente texto público. As cópias continuam legíveis offline. Não instala Skills, não publica e não envia arquivos." });
    el.createEl("p", { text: "Origem autorizada: " + OFFICIAL_ORIGIN + ". O recebimento automático é opcional e verifica no máximo uma vez a cada 30 minutos, com o Obsidian aberto." });
    new Setting(el).setName("Permitir checar inscrições").addToggle((v) => v.setValue(p.settings.enabled)
      .onChange(async (value) => {
        p.settings.enabled = value;
        if (!value) p.active?.abort();
        await p.saveSettings();
        this.display();
      }));
    new Setting(el).setName("Checar periodicamente enquanto o Obsidian estiver aberto")
      .addToggle((v) => v.setValue(p.settings.automatic).setDisabled(!p.settings.enabled)
        .onChange(async (value) => { p.settings.automatic = value; await p.saveSettings(); }));
    new Setting(el).setName("Verificar inscrições agora")
      .addButton((b) => b.setButtonText("Checar agora").setDisabled(!p.settings.enabled)
        .onClick(() => p.run(true)));
    el.createEl("p", { text: "Se houver primeira cópia diferente sem base Roforge, ela fica intocada, a menos que você permita anexar uma revisão inteira nessa inscrição." });
    const pending = p.removals().filter((row) => row.status !== "keep").length;
    new Setting(el).setName("Notas removidas: " + pending + " para revisar")
      .addButton((b) => b.setButtonText("Abrir lista").onClick(() => p.openReview(false)));
    for (const row of p.settings.subscriptions) {
      new Setting(el).setName(keyOf(row) + (row.enabled ? "" : " · pausada"))
        .setDesc(row.folder ? "Pasta local: " + row.folder : "Referências de Skill em Roforge Sync/skill")
        .addToggle((v) => v.setTooltip("Anexar revisão inteira quando não existir base")
          .setValue(row.withoutBase === "append").onChange(async (value) => {
            p.active?.abort(); row.withoutBase = value ? "append" : "review"; await p.saveSettings();
          }))
        .addButton((b) => b.setButtonText(row.enabled ? "Desativar inscrição" : "Reativar inscrição")
          .onClick(() => new Consent(p, row, row.enabled ? "disable" : "enable").open()));
    }
    let kind = "vault", slug = "";
    new Setting(el).setName("Nova inscrição por slug público")
      .addDropdown((d) => d.addOption("vault", "Vault").addOption("skill", "Skill").setValue(kind).onChange((value) => { kind = value; }))
      .addText((t) => t.setPlaceholder("Ex.: doom").onChange((value) => { slug = value.trim(); }))
      .addButton((b) => b.setButtonText("Revisar inscrição").onClick(() => {
        if (!validSlug(slug)) { new Notice("Informe um slug público válido."); return; }
        new Consent(p, { kind, slug }, "enable").open();
      }));
  }
}

module.exports = class RoforgeOfflineSync extends Plugin {
  async onload() {
    this.settings = readSettings(await this.loadData());
    this.queue = Promise.resolve();
    this.baselineCache = new Map();
    this.stopped = false;
    if (!Platform.isDesktopApp || !(this.app.vault.adapter instanceof FileSystemAdapter) ||
        typeof this.app.vault.process !== "function") {
      new Notice("Roforge Offline Sync requer Obsidian desktop com edição atômica disponível.");
      return;
    }
    this.store = await createDiskStore(this.app.vault.adapter.getBasePath(), async (relative, callback) => {
      const file = this.app.vault.getAbstractFileByPath(relative);
      if (!(file instanceof TFile)) throw new Error("A nota ainda não está reconhecida pelo Obsidian.");
      return this.app.vault.process(file, callback);
    });
    this.addSettingTab(this.tab = new SyncSettings(this));
    this.addCommand({ id: "check-now", name: "Verificar inscrições", callback: () => this.run(true) });
    this.addCommand({ id: "review-removed", name: "Revisar notas removidas", callback: () => this.openReview(false) });
    this.registerEvent(this.app.vault.on("delete", (file) => { void this.onRemoval(file.path).catch(() => {}); }));
    this.registerEvent(this.app.vault.on("rename", (_file, oldPath) => { void this.onRemoval(oldPath).catch(() => {}); }));
    this.registerObsidianProtocolHandler("roforge-sync", (params) => {
      try {
        // Op é separado do campo action reservado pelo Obsidian.
        const target = decodeAction(params);
        new Consent(this, target, target.action).open();
      } catch { new Notice("Link Roforge inválido. Nenhuma inscrição foi alterada."); }
    });
    this.registerInterval(window.setInterval(() => {
      if (this.settings.enabled && this.settings.automatic) void this.run(false);
    }, INTERVAL));
  }
  onunload() { this.stopped = true; this.active?.abort(); }
  saveSettings() {
    const snapshot = JSON.parse(JSON.stringify(this.settings));
    const saving = this.queue.catch(() => {}).then(() => this.saveData(snapshot));
    this.queue = saving;
    return saving;
  }
  async subscribe(target, folder, allowRoot) {
    const id = selector(target), key = keyOf(id);
    const previous = this.settings.subscriptions.find((sub) => keyOf(sub) === key);
    if (previous?.enabled) throw new Error("Esta inscrição já está ativa.");
    if (!previous && this.settings.subscriptions.length >= MAX_SUBSCRIPTIONS) throw new Error("Limite de inscrições alcançado.");
    if (previous && id.kind === "vault" && previous.folder !== folder.trim()) {
      throw new Error("A inscrição só pode ser retomada no mesmo destino.");
    }
    let destination;
    if (id.kind === "vault") {
      if (folder.trim() === "." && allowedDoomRoot({ ...id, folder: ".", doomRootApproved: allowRoot })) {
        destination = ".";
      } else {
        destination = sanitizePath(folder.trim(), true).join("/");
        const existing = this.app.vault.getAbstractFileByPath(destination);
        if (!(existing instanceof TFolder)) throw new Error("Escolha uma subpasta existente neste cofre.");
        await this.store.assertDestination(destination);
      }
      const destinations = this.settings.subscriptions.filter((x) => x.folder && keyOf(x) !== key).map((x) => (x.folder === "." ? DOOM_MOUNT : x.folder).normalize("NFKC").toLowerCase());
      const normalized = (destination === "." ? DOOM_MOUNT : destination).normalize("NFKC").toLowerCase();
      if (destinations.some((x) => x === normalized || x.startsWith(normalized + "/") || normalized.startsWith(x + "/"))) {
        throw new Error("Escolha uma pasta que não faça parte de outra inscrição.");
      }
    }
    const row = subscriptionMode(this.settings, id, true, destination);
    row.doomRootApproved = destination === "." && allowRoot === true;
    await this.saveSettings();
    new Notice("Inscrição adicionada. Confira a chave geral de sincronização nas configurações.");
    this.tab?.display();
  }
  async remove(target) {
    const id = selector(target);
    this.active?.abort();
    if (subscriptionMode(this.settings, id, false)) {
      await this.saveSettings();
      new Notice("Inscrição desativada. As notas e registros de remoção permanecem.");
      this.tab?.display();
    }
  }
  receiptsFor(sub) {
    const id = keyOf(sub);
    if (!this.baselineCache.has(id)) this.baselineCache.set(id, decodeReceipts(this.settings.baselines[id]));
    return this.baselineCache.get(id);
  }
  async saveReceipts(sub) {
    const key = keyOf(sub);
    if (!this.settings.subscriptions.some((r) => keyOf(r) === key)) return;
    this.settings.baselines[key] = encodeReceipts(this.receiptsFor(sub));
    await this.saveSettings();
  }
  removals() {
    const rows = [];
    for (const sub of this.settings.subscriptions) {
      for (const [file, r] of Object.entries(this.receiptsFor(sub))) {
        if (!r || !["pending", "keep"].includes(r.tombstone)) continue;
        try {
          sanitizePath(file);
          rows.push({ sub, path: file, status: r.tombstone, record: r });
        } catch { /* A corrupted local state cannot select a path. */ }
      }
    }
    return rows;
  }
  async openReview(automatic) {
    if (this.review || this.stopped) return;
    const waiting = this.removals().filter((x) => x.sub.enabled && x.status === "pending" && !x.record.asked);
    if (automatic && (!this.settings.enabled || !waiting.length)) return;
    this.review = new RemovalReview(this);
    for (const r of waiting) r.record.asked = true;
    const touched = new Map(waiting.map((r) => [keyOf(r.sub), r.sub]));
    for (const sub of touched.values()) await this.saveReceipts(sub).catch(() => {});
    if (this.stopped) { this.review = null; return; }
    this.review.open();
  }
  async onRemoval(localPath) {
    const target = localPath.normalize("NFC");
    const changed = [];
    for (const sub of this.settings.subscriptions) {
      const scope = allowedDoomRoot(sub) ? DOOM_MOUNT : sub.folder || ("Roforge Sync/skill/" + sub.slug);
      if (!(target === scope || target.startsWith(scope + "/") || scope.startsWith(target + "/"))) continue;
      const receipts = this.receiptsFor(sub);
      let found = false;
      for (const [remote, r] of Object.entries(receipts)) {
        if (!r || r.tombstone) continue;
        try {
          const local = managedPaths(sub, remote).primary.join("/");
          if (local === target || local.startsWith(target + "/")) {
            receipts[remote] = { ...r, tombstone: "pending", asked: false };
            found = true;
          }
        } catch { /* Ignore invalid saved entries. */ }
      }
      if (found) changed.push(sub);
    }
    for (const sub of changed) await this.saveReceipts(sub);
    if (changed.length) await this.openReview(true);
  }
  async keepRemoved(sub, file) {
    const r = this.receiptsFor(sub)[file];
    if (!r?.tombstone) return;
    r.tombstone = "keep"; r.asked = true;
    await this.saveReceipts(sub);
  }
  async restore(sub, file) {
    if (!this.settings.enabled || !sub.enabled || this.active || this.stopped || !this.receiptsFor(sub)[file]?.tombstone) {
      new Notice("Aguarde a checagem ou habilite a sincronização antes de restaurar."); return false;
    }
    const controller = new AbortController();
    this.active = controller;
    try {
      const result = await sync({ enabled: true, origin: OFFICIAL_ORIGIN, signal: controller.signal,
        target: sub, store: this.store, receipts: this.receiptsFor(sub), restorePath: file });
      if (controller.signal.aborted) return false;
      await this.saveReceipts(sub);
      if (result.restored !== 1) { new Notice("A versão oficial não está disponível ou já há algo no destino. Nada foi sobrescrito."); return false; }
      new Notice("Versão oficial restaurada. As edições removidas não são recuperadas por este plugin.");
      return true;
    } catch { if (!controller.signal.aborted) new Notice("Não foi possível restaurar com segurança."); return false; }
    finally { if (this.active === controller) this.active = null; }
  }
  async run(manual) {
    if (this.stopped || !this.store || !this.settings.enabled || !this.settings.subscriptions.some((s) => s.enabled) || this.active) {
      if (manual && !this.stopped) new Notice("Nenhuma checagem disponível: configure e habilite as inscrições, ou aguarde a checagem atual.");
      return;
    }
    if (navigator.onLine === false) {
      if (manual) new Notice("Sem rede. Suas cópias continuam disponíveis offline.");
      return;
    }
    const controller = new AbortController();
    this.active = controller;
    const totals = { added: 0, appended: 0, pending: 0, unavailable: 0, errors: 0 };
    try {
      for (const row of this.settings.subscriptions.filter((s) => s.enabled)) {
        if (controller.signal.aborted || !this.settings.enabled) break;
        const receipts = this.receiptsFor(row);
        try {
          let localChange = false;
          for (const [remote, item] of Object.entries(receipts)) {
            if (!item || item.tombstone) continue;
            try {
              const local = await this.store.inspect(managedPaths(row, remote).primary, 0, controller.signal);
              if (local === null) {
                receipts[remote] = { ...item, tombstone: "pending", asked: false };
                localChange = true;
              }
            } catch { /* A symlink, invalid path or interruption is not treated as a deletion. */ }
          }
          if (localChange && !controller.signal.aborted) await this.saveReceipts(row);
          const result = await sync({ enabled: true, origin: OFFICIAL_ORIGIN, signal: controller.signal,
            target: row, store: this.store, receipts, withoutBase: row.withoutBase });
          if (!controller.signal.aborted) {
            await this.saveReceipts(row);
            for (const k of ["added", "appended", "pending", "unavailable"]) totals[k] += result[k];
          }
        } catch {
          if (!controller.signal.aborted) { totals.errors++; await this.saveReceipts(row).catch(() => {}); }
        }
      }
      if (!controller.signal.aborted && (manual || totals.added || totals.appended)) {
        new Notice("Roforge: " + totals.added + " novas; " + totals.appended + " com acréscimos; " +
          (totals.pending + totals.unavailable) + " para revisar; " + totals.errors + " inscrições indisponíveis.");
      }
    } finally {
      if (this.active === controller) this.active = null;
      if (!controller.signal.aborted) await this.openReview(true);
    }
  }
};
