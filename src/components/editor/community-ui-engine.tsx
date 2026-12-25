"use client";
import {FloatingField} from "@/components/ui/floating-field";

import { useEffect, useState } from "react";
import { Download, RefreshCw, Search, ExternalLink } from "lucide-react";
import { COMMUNITY_UI_MAX_BYTES, isCommunityUiDocument, isCommunityUiImage, readCommunityUiFile } from "@/lib/ui/community-ui";
import { createDefaultDocument, createNodeForClass } from "@/lib/ui/editor-document";
import type { UiDocument } from "@/lib/ui/schema";

type Entry = {
  id: string; title: string; description: string; kind: string; category: string;
  availability?: string; status?: string; author?: { display_name?: string; username?: string } | null;
  source_url?: string | null; file_manifest?: { path: string; bytes?: number }[];
  previewDocument?: UiDocument;
};
const api = (entry: Pick<Entry, "kind">) => entry.kind === "asset" ? "/api/v3.5/community/submissions" : "/api/v3/community/submissions";
const compatible = (path: string) => isCommunityUiDocument(path) || isCommunityUiImage(path);

async function fetchGroups(offsets: (number | null)[], signal?: AbortSignal) {
  return Promise.all([["asset", "/api/v3.5/community/submissions"], ["template", "/api/v3/community/submissions"]].map(async ([kind, base], index) => {
    const offset = offsets[index];
    if (offset === null) return { results: [] as Entry[], next_offset: null };
    const response = await fetch(base + "?discipline=ui&kind=" + kind + "&sort=recent&limit=100&offset=" + offset, { signal, cache: "no-store" });
    if (!response.ok) throw new Error("Não foi possível carregar a comunidade.");
    const data = await response.json() as { results?: Entry[]; next_offset?: number | null };
    return { results: data.results ?? [], next_offset: data.next_offset ?? null };
  }));
}

function previewEntries(): Entry[] {
  return ["HUD de aventura", "Menu de inventário"].map((title, index) => {
    const doc = createDefaultDocument();
    const frame = createNodeForClass("Frame", "preview-frame");
    frame.name = title;
    const label = createNodeForClass("TextLabel", "preview-label");
    label.properties.Text = title;
    frame.children = [label];
    doc.name = title;
    doc.root.children = [frame];
    return { id: "preview-" + index, title, description: "Exemplo local para testar a importação de interfaces.", kind: "template",
      category: "UI", availability: "available", previewDocument: doc };
  });
}

export function CommunityUiEngine({ onDocument, onImage }: {
  onDocument: (document: unknown) => void; onImage: (file: File) => Promise<void>;
}) {
  const preview = process.env.NEXT_PUBLIC_ROFORGE_PREVIEW === "1";
  const [entries, setEntries] = useState<Entry[]>([]);
  const [selected, setSelected] = useState<Entry | null>(null);
  const [query, setQuery] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [cursors, setCursors] = useState<(number | null)[]>([null, null]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setSelected(null); setError(""); setNotice("");
    if (preview) { setEntries(previewEntries()); return () => controller.abort(); }
    setLoading(true);
    fetchGroups([0, 0], controller.signal).then(groups => {
      if (!controller.signal.aborted) { setEntries(groups.flatMap(group => group.results)); setCursors(groups.map(group => group.next_offset)); }
    }).catch(err => { if (!controller.signal.aborted) { setEntries([]); setError(err instanceof Error ? err.message : "Falha ao carregar."); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [refresh, preview]);

  const loadMore = async () => {
    setLoading(true); setError("");
    try {
      const groups = await fetchGroups(cursors);
      setEntries(current => [...current, ...groups.flatMap(group => group.results)]);
      setCursors(groups.map(group => group.next_offset));
    } catch (err) { setError(err instanceof Error ? err.message : "Falha ao carregar."); }
    finally { setLoading(false); }
  };
  const inspect = async (entry: Entry) => {
    setError(""); setNotice(""); setSelected(null);
    if (entry.previewDocument) { setSelected(entry); return; }
    setBusy(true);
    try {
      const response = await fetch(api(entry) + "/" + encodeURIComponent(entry.id), { cache: "no-store" });
      if (!response.ok) throw new Error("Não foi possível abrir esta contribuição.");
      const data = await response.json() as { entry: Entry };
      setSelected(data.entry);
    } catch (err) { setError(err instanceof Error ? err.message : "Falha ao abrir."); }
    finally { setBusy(false); }
  };
  const importFile = async (entry: Entry, path?: string) => {
    setBusy(true); setError(""); setNotice("");
    try {
      if (entry.previewDocument) onDocument(entry.previewDocument);
      else {
        if (!path) throw new Error("Selecione um arquivo.");
        const meta = entry.file_manifest?.find(file => file.path === path);
        if ((meta?.bytes ?? 0) > COMMUNITY_UI_MAX_BYTES) throw new Error("O arquivo excede 8 MB.");
        const response = await fetch(api(entry) + "/" + encodeURIComponent(entry.id) + "/files?path=" + encodeURIComponent(path), { cache: "no-store" });
        if (!response.ok) throw new Error("Arquivo indisponível para importação.");
        const { url } = await response.json() as { url: string };
        const file = await readCommunityUiFile(url, path);
        if (isCommunityUiDocument(path)) onDocument(JSON.parse(await file.text()));
        else await onImage(file);
      }
      setNotice("Interface adicionada ao canvas.");
    } catch (err) { setError(err instanceof Error ? err.message : "Falha na importação."); }
    finally { setBusy(false); }
  };
  const filtered = entries.filter(entry => (entry.title + " " + entry.description + " " + entry.category).toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return <section className="studio-community-ui">
    <div className="studio-community-title"><strong>Comunidade UI</strong><button type="button" aria-label="Atualizar comunidade" onClick={() => setRefresh(n => n + 1)}><RefreshCw size={14}/></button></div>
    <p>Interfaces e referências de UX publicadas pela comunidade.</p>
    {preview && <p className="studio-community-note">Exemplos locais da prévia.</p>}
    <FloatingField label="Buscar UI ou UX..." shellClassName="roforge-search" leading={<Search size={14}/>} value={query} onChange={e => setQuery(e.target.value)}/>
    {loading && <p role="status">Carregando interfaces…</p>}
    {!loading && !filtered.length && !error && <p>Nenhuma interface encontrada.</p>}
    <div className="studio-community-results">{filtered.map(entry => <button key={entry.id} type="button" disabled={busy}
      aria-pressed={selected?.id === entry.id} onClick={() => void inspect(entry)}>
      <strong>{entry.title}</strong><small>{entry.category} · {entry.author?.display_name || entry.author?.username || "Comunidade"}</small>
    </button>)}</div>
    {!preview && cursors.some(cursor => cursor !== null) && <button type="button" disabled={loading} onClick={() => void loadMore()}>Carregar mais</button>}
    {selected && <div className="studio-community-detail">
      <strong>{selected.title}</strong><p>{selected.description}</p>
      {selected.availability && selected.availability !== "available" ? <p>Arquivo ainda indisponível.</p> :
        selected.previewDocument ? <button type="button" disabled={busy} onClick={() => void importFile(selected)}><Download size={14}/> Usar interface</button> :
        (selected.file_manifest ?? []).filter(file => compatible(file.path)).map(file => <button type="button" key={file.path} disabled={busy}
          onClick={() => void importFile(selected, file.path)}><Download size={14}/> {file.path.split("/").pop()}</button>)}
      {!selected.previewDocument && !(selected.file_manifest ?? []).some(file => compatible(file.path)) && <p>Sem JSON Roforge ou imagem compatível neste pacote.</p>}
      {selected.source_url?.startsWith("https://") && <a href={selected.source_url} target="_blank" rel="noreferrer"><ExternalLink size={13}/> Fonte</a>}
    </div>}
    {busy && <p role="status">Processando…</p>}
    {error && <p role="alert" className="roforge-image-error">{error}</p>}
    {notice && <p role="status" className="studio-community-note">{notice}</p>}
  </section>;
}
