"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createDefaultDocument } from "@/lib/ui/editor-document";
import type { UiDocument } from "@/lib/ui/schema";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useAuthUser } from "@/lib/supabase/use-auth";
import { cloudProjectPayload, parseCloudDocument } from "./project-document";
import { missingProjectFeed, PROJECT_COLUMNS, projectSummarySchema, type ProjectSummary } from "./project-feed";
import { useCloudProjectIndex } from "./use-cloud-project-index";

type CloudStatus = "local" | "loading" | "pending" | "saving" | "saved" | "conflict" | "error";
type RemoteNotice = { id: string; summary: ProjectSummary | null };
const DOCUMENT_COLUMNS = `${PROJECT_COLUMNS},document_json` as const;

function failureMessage(error: unknown) {
  return error instanceof Error ? error.message
    : typeof error === "object" && error !== null && "message" in error && typeof error.message === "string"
      ? error.message : "Erro ao sincronizar o projeto.";
}

export function useCloudProjects(document: UiDocument, onOpen: (next: UiDocument) => void) {
  const { user, loading: authLoading } = useAuthUser();
  const ownerId = user?.id ?? null;
  const [projectId, setProjectId] = useState<string | null>(null);
  const [liveSessionId, setLiveSessionId] = useState<string | null>(null);
  const [liveRevision, setLiveRevision] = useState(0);
  const [status, setStatus] = useState<CloudStatus>("local");
  const [error, setError] = useState<string | null>(null);

  const owner = useRef(ownerId);
  const documentRef = useRef(document);
  const onOpenRef = useRef(onOpen);
  const projectIdRef = useRef<string | null>(null);
  const base = useRef({ revision: 0, signature: null as string | null });
  const savePromise = useRef<Promise<boolean> | null>(null);
  const liveRead = useRef<Promise<void> | null>(null);
  const pendingLive = useRef<ProjectSummary | null>(null);
  const accountEpoch = useRef(0);
  const switchEpoch = useRef(0);
  const conflict = useRef(false);
  const deleting = useRef<{ id: string; ownerId: string } | null>(null);
  const legacySave = useRef(false);

  useEffect(() => {
    documentRef.current = document;
    onOpenRef.current = onOpen;
  }, [document, onOpen]);

  const clearCloudBinding = useCallback(() => {
    projectIdRef.current = null;
    base.current = { revision: 0, signature: null };
    pendingLive.current = null;
    conflict.current = false;
    setProjectId(null);
    setLiveRevision(0);
    setLiveSessionId(null);
  }, []);

  useEffect(() => {
    const previous = owner.current;
    if (previous === ownerId) return;
    owner.current = ownerId;
    accountEpoch.current++;
    switchEpoch.current++;
    savePromise.current = null;
    liveRead.current = null;
    deleting.current = null;
    if (previous) {
      const blank = createDefaultDocument();
      documentRef.current = blank;
      onOpenRef.current(blank);
    }
    clearCloudBinding();
    setError(null);
    setStatus("local");
  }, [ownerId, clearCloudBinding]);

  const showConflict = useCallback(() => {
    conflict.current = true;
    setStatus("conflict");
    setError("Chegou uma alteração Live enquanto este editor tinha mudanças locais pendentes. Reabra o projeto para carregar a versão sincronizada.");
  }, []);

  const receive = useCallback((notice: RemoteNotice) => {
    const id = projectIdRef.current;
    if (notice.id !== id) return;
    if (!notice.summary) {
      if (deleting.current?.id === id && deleting.current?.ownerId === owner.current) return;
      // A deletion elsewhere must not re-upload or discard the local document.
      clearCloudBinding();
      setStatus("local");
      setError("Este projeto foi excluído da nuvem. O documento aberto segue neste editor e pode ser salvo como uma nova cópia.");
      return;
    }
    const { summary } = notice;
    if (summary.live_revision < base.current.revision) return;
    if (summary.live_revision === base.current.revision) {
      setLiveSessionId(summary.live_session_id);
      return;
    }
    if (!pendingLive.current || summary.live_revision >= pendingLive.current.live_revision) pendingLive.current = summary;
    if (liveRead.current) return;
    const viewer = owner.current;
    const epoch = accountEpoch.current;
    const matches = () => viewer && owner.current === viewer && accountEpoch.current === epoch && projectIdRef.current === id;
    const task = (async () => {
      // An echo of our own save may arrive before its HTTP acknowledgement.
      if (savePromise.current) await savePromise.current;
      if (!matches()) return;
      const planned = pendingLive.current;
      pendingLive.current = null;
      if (!planned || planned.id !== id) return;
      if (planned.live_revision <= base.current.revision) return;
      if (JSON.stringify(documentRef.current) !== base.current.signature) { showConflict(); return; }
      const { data, error: queryError } = await supabaseBrowser().from("ui_projects").select(DOCUMENT_COLUMNS)
        .eq("id", id).eq("owner_id", viewer!).maybeSingle();
      if (!matches()) return;
      if (queryError) throw queryError;
      if (!data) {
        clearCloudBinding();
        setStatus("local");
        setError("Este projeto não está mais disponível na nuvem. O documento aberto foi mantido neste editor.");
        return;
      }
      const row = projectSummarySchema.parse(data);
      if (row.live_revision < planned.live_revision || row.live_revision <= base.current.revision) return;
      if (JSON.stringify(documentRef.current) !== base.current.signature) { showConflict(); return; }
      const incoming = parseCloudDocument(data.document_json);
      const signature = JSON.stringify(incoming);
      if (signature !== base.current.signature) {
        documentRef.current = incoming;
        onOpenRef.current(incoming);
      }
      // The base revision only advances when we have received this document
      // or saved it ourselves. A conflict never enables overwriting it later.
      base.current = { revision: row.live_revision, signature };
      conflict.current = false;
      setLiveRevision(row.live_revision);
      setLiveSessionId(row.live_session_id);
      setStatus("saved");
      setError(null);
    })();
    liveRead.current = task;
    void task.catch((cause) => {
      if (matches()) { setError(failureMessage(cause)); setStatus("error"); }
    }).finally(() => {
      if (liveRead.current !== task) return;
      liveRead.current = null;
      if (matches() && pendingLive.current) receive({ id: pendingLive.current.id, summary: pendingLive.current });
    });
  }, [clearCloudBinding, showConflict]);

  const index = useCloudProjectIndex(ownerId, { activeId: () => projectIdRef.current, onActive: receive });
  const { record, hint } = index;

  const saveNow = useCallback(async (documentOverride?: UiDocument): Promise<boolean> => {
    const viewer = owner.current;
    const epoch = accountEpoch.current;
    const selected = projectIdRef.current;
    const matches = () => owner.current === viewer && accountEpoch.current === epoch && projectIdRef.current === selected;
    if (savePromise.current) {
      const completed = await savePromise.current;
      if (!completed || owner.current !== viewer || accountEpoch.current !== epoch ||
          (selected && projectIdRef.current !== selected)) return false;
      const latest = documentOverride ?? documentRef.current;
      return JSON.stringify(latest) === base.current.signature || saveNow(latest);
    }
    if (!viewer) {
      setError("Entre com Google para salvar na nuvem.");
      return false;
    }
    if (conflict.current) { showConflict(); return false; }
    const currentDoc = documentOverride ?? documentRef.current;
    const signature = JSON.stringify(currentDoc);
    if (selected && signature === base.current.signature) return true;

    const task = (async () => {
      setError(null);
      setStatus("saving");
      try {
        const payload = cloudProjectPayload(currentDoc);
        const client = supabaseBrowser();
        let summary: ProjectSummary;
        let savedRevision: number;
        if (selected) {
          const args = { p_id: selected, p_expected_revision: base.current.revision, p_document: payload.document_json };
          const result = legacySave.current ? null : await client.rpc("save_live_ui_project_summary", args);
          if (!matches()) return false;
          if (!result || missingProjectFeed(result.error)) {
            legacySave.current = true;
            // Compatible with the deployed schema until the migration is applied.
            const legacy = await client.rpc("save_live_ui_project", args);
            if (!matches()) return false;
            if (legacy.error) throw legacy.error;
            savedRevision = Number(legacy.data?.[0]?.saved_revision);
            if (!Number.isSafeInteger(savedRevision) || savedRevision <= args.p_expected_revision) {
              throw new Error("O salvamento não retornou uma revisão válida.");
            }
            const read = await client.from("ui_projects").select(PROJECT_COLUMNS).eq("id", selected).eq("owner_id", viewer).single();
            if (!matches()) return false;
            if (read.error) throw read.error;
            summary = projectSummarySchema.parse(read.data);
          } else {
            if (result.error) throw result.error;
            summary = projectSummarySchema.parse(result.data);
            savedRevision = summary.live_revision;
          }
        } else {
          const result = await client.from("ui_projects").insert({ ...payload, owner_id: viewer })
            .select(PROJECT_COLUMNS).single();
          if (!matches()) return false;
          if (result.error) throw result.error;
          summary = projectSummarySchema.parse(result.data);
          savedRevision = summary.live_revision;
        }
        if (!matches()) return false;
        base.current = { revision: savedRevision, signature };
        projectIdRef.current = summary.id;
        setProjectId(summary.id);
        setLiveRevision(savedRevision);
        setLiveSessionId(summary.live_session_id);
        record(viewer, { id: summary.id, summary });
        setStatus(JSON.stringify(documentRef.current) === signature ? "saved" : "pending");
        if (summary.live_revision > savedRevision) receive({ id: summary.id, summary });
        return true;
      } catch (cause) {
        if (!matches()) return false;
        if ((cause instanceof Error || (typeof cause === "object" && cause !== null && "message" in cause)) &&
          String(cause.message).includes("LIVE_REVISION_CONFLICT")) showConflict();
        else { setError(failureMessage(cause)); setStatus("error"); }
        return false;
      }
    })();
    savePromise.current = task;
    try { return await task; }
    finally { if (savePromise.current === task) savePromise.current = null; }
  }, [receive, record, showConflict]);

  useEffect(() => {
    if (!ownerId || !projectId || conflict.current || JSON.stringify(document) === base.current.signature) return;
    setStatus("pending");
    const timeout = window.setTimeout(() => { void saveNow(); }, liveSessionId ? 500 : 1800);
    return () => window.clearTimeout(timeout);
  }, [document, projectId, ownerId, saveNow, liveSessionId]);

  const flushBeforeSwitch = useCallback(async () => {
    const currentId = projectIdRef.current;
    if (currentId && JSON.stringify(documentRef.current) !== base.current.signature) {
      if (!await saveNow()) return false;
      // An edit may have occurred during the request; don't discard it.
      if (JSON.stringify(documentRef.current) !== base.current.signature && !await saveNow()) return false;
      return JSON.stringify(documentRef.current) === base.current.signature;
    }
    if (!currentId && JSON.stringify(documentRef.current) !== JSON.stringify(createDefaultDocument())) {
      return window.confirm("O projeto local ainda não foi salvo. Deseja descartá-lo?");
    }
    return true;
  }, [saveNow]);

  const openCloudDocument = useCallback(async (id: string, reload: boolean) => {
    const viewer = owner.current;
    const previous = projectIdRef.current;
    if (!viewer || !id || (!reload && id === previous)) return;
    const epoch = ++switchEpoch.current;
    const matches = () => owner.current === viewer && switchEpoch.current === epoch && projectIdRef.current === previous;
    if (!reload && !await flushBeforeSwitch()) return;
    if (!matches()) return;
    setStatus("loading");
    setError(null);
    try {
      const { data, error: queryError } = await supabaseBrowser().from("ui_projects").select(DOCUMENT_COLUMNS)
        .eq("id", id).eq("owner_id", viewer).single();
      if (!matches()) return;
      if (queryError) throw queryError;
      const row = projectSummarySchema.parse(data);
      const latestHint = hint(viewer, row.id);
      if (latestHint === null) throw new Error("Este projeto já foi excluído da nuvem.");
      const opened = parseCloudDocument(data.document_json);
      const activeRevision = projectIdRef.current === id ? base.current.revision : 0;
      if (row.live_revision < activeRevision) { setStatus("saved"); return; }
      documentRef.current = opened;
      onOpenRef.current(opened);
      projectIdRef.current = row.id;
      base.current = { revision: row.live_revision, signature: JSON.stringify(opened) };
      conflict.current = false;
      setLiveRevision(row.live_revision);
      setLiveSessionId(row.live_session_id);
      setProjectId(row.id);
      setStatus("saved");
      record(viewer, { id: row.id, summary: row });
      if (latestHint) receive({ id: row.id, summary: latestHint });
    } catch (cause) {
      if (matches()) { setError(failureMessage(cause)); setStatus("error"); }
    }
  }, [flushBeforeSwitch, record, receive, hint]);

  const openProject = useCallback((id: string) => openCloudDocument(id, false), [openCloudDocument]);
  const reloadProject = useCallback(async () => {
    const id = projectIdRef.current;
    if (id) await openCloudDocument(id, true);
  }, [openCloudDocument]);

  const newProject = useCallback(async () => {
    const epoch = ++switchEpoch.current;
    if (!await flushBeforeSwitch() || epoch !== switchEpoch.current) return;
    const blank = createDefaultDocument();
    documentRef.current = blank;
    onOpenRef.current(blank);
    clearCloudBinding();
    setStatus("local");
    setError(null);
  }, [clearCloudBinding, flushBeforeSwitch]);

  const deleteProject = useCallback(async () => {
    const id = projectIdRef.current;
    const viewer = owner.current;
    const epoch = accountEpoch.current;
    if (!id || !viewer || !window.confirm("Excluir este projeto da nuvem permanentemente?")) return;
    const pendingDelete = { id, ownerId: viewer };
    deleting.current = pendingDelete;
    const result = await supabaseBrowser().from("ui_projects").delete().eq("id", id).eq("owner_id", viewer);
    if (deleting.current === pendingDelete) deleting.current = null;
    if (owner.current !== viewer || accountEpoch.current !== epoch) return;
    if (result.error) { setError(result.error.message); setStatus("error"); return; }
    record(viewer, { id, summary: null });
    if (projectIdRef.current !== id) return;
    const blank = createDefaultDocument();
    documentRef.current = blank;
    onOpenRef.current(blank);
    clearCloudBinding();
    setError(null);
    setStatus("local");
  }, [clearCloudBinding, record]);

  const listOnlyError = status === "local" && !error && index.listError;
  return {
    user, authLoading, projects: index.projects, projectId, live: Boolean(liveSessionId), liveSessionId, liveRevision,
    status: listOnlyError ? "error" as const : status, error: error ?? index.listError, listLoading: index.listLoading,
    saveNow, openProject, reloadProject, newProject, deleteProject,
    statusLabel: listOnlyError ? "Erro ao carregar projetos"
      : status === "local" ? "Local" : status === "loading" ? "Abrindo…"
      : status === "pending" ? "Pendente" : status === "saving" ? "Salvando…"
      : status === "saved" ? (liveSessionId ? "Live sincronizado" : "Salvo na nuvem")
      : status === "conflict" ? "Conflito Live" : "Erro ao salvar",
  };
}
