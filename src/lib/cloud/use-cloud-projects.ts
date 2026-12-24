"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createDefaultDocument } from "@/lib/ui/editor-document";
import type { UiDocument } from "@/lib/ui/schema";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useAuthUser } from "@/lib/supabase/use-auth";
import { cloudProjectPayload, parseCloudDocument } from "./project-document";

type ProjectSummary = { id: string; name: string; updated_at: string; live_revision?: number; live_session_id?: string | null };
type ProjectRow = ProjectSummary & { document_json: unknown; live_origin?: string | null };
type CloudStatus = "local" | "loading" | "pending" | "saving" | "saved" | "conflict" | "error";

function sameDocument(first: UiDocument, second: UiDocument) {
  return JSON.stringify(first) === JSON.stringify(second);
}

function failureMessage(error: unknown) {
  return error instanceof Error ? error.message : "Erro ao sincronizar o projeto.";
}

export function useCloudProjects(document: UiDocument, onOpen: (next: UiDocument) => void) {
  const { user, loading: authLoading } = useAuthUser();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [liveSessionId, setLiveSessionId] = useState<string | null>(null);
  const [liveRevision, setLiveRevision] = useState(0);
  const [status, setStatus] = useState<CloudStatus>("local");
  const [error, setError] = useState<string | null>(null);
  const [listLoading, setListLoading] = useState(false);

  const userRef = useRef(user);
  const documentRef = useRef(document);
  const onOpenRef = useRef(onOpen);
  const projectIdRef = useRef<string | null>(null);
  const liveRevisionRef = useRef(0);
  const lastSavedRef = useRef<string | null>(null);
  const savePromiseRef = useRef<Promise<boolean> | null>(null);
  const savingSignatureRef = useRef<string | null>(null);
  const lastUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    userRef.current = user;
    documentRef.current = document;
    onOpenRef.current = onOpen;
    projectIdRef.current = projectId;
    liveRevisionRef.current = liveRevision;
  }, [user, document, onOpen, projectId, liveRevision]);

  useEffect(() => {
    let cancelled = false;
    const userId = user?.id ?? null;
    if (lastUserIdRef.current && lastUserIdRef.current !== userId) {
      const blank = createDefaultDocument();
      onOpenRef.current(blank);
      documentRef.current = blank;
    }
    lastUserIdRef.current = userId;
    projectIdRef.current = null;
    liveRevisionRef.current = 0;
    lastSavedRef.current = null;
    setProjectId(null);
    setLiveSessionId(null);
    setLiveRevision(0);
    setProjects([]);
    setError(null);
    setStatus("local");

    if (!userId) return;
    setListLoading(true);
    void supabaseBrowser().from("ui_projects")
      .select("id,name,updated_at,live_revision,live_session_id")
      .eq("owner_id", userId)
      .order("updated_at", { ascending: false })
      .limit(100)
      .then(({ data, error: queryError }) => {
        if (cancelled) return;
        if (queryError) {
          setError(queryError.message);
          setStatus("error");
        } else {
          setProjects((data ?? []) as ProjectSummary[]);
        }
        setListLoading(false);
      });
    return () => { cancelled = true; };
  }, [user?.id]);

  useEffect(() => {
    if (!user) return;
    const client = supabaseBrowser();
    const channel = client.channel("roforge-ui-project-list-" + user.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "ui_projects" }, () => {
        void client.from("ui_projects").select("id,name,updated_at,live_revision,live_session_id")
          .eq("owner_id", user.id).order("updated_at", { ascending: false }).limit(100)
          .then(({ data }) => { if (data) setProjects(data as ProjectSummary[]); });
      }).subscribe();
    return () => { void client.removeChannel(channel); };
  }, [user?.id]);

  useEffect(() => {
    if (!user || !projectId) return;
    const client = supabaseBrowser();
    const refreshLive = () => {
        void client.from("ui_projects").select("id,name,updated_at,document_json,live_revision,live_session_id,live_origin")
          .eq("id", projectId).eq("owner_id", user.id).maybeSingle().then(({ data, error: queryError }) => {
            if (queryError || !data || projectIdRef.current !== projectId) return;
            try {
              const row = data as ProjectRow;
              if ((row.live_revision ?? 0) < liveRevisionRef.current) return;
              const incoming = parseCloudDocument(row.document_json);
              const signature = JSON.stringify(incoming);
              setLiveSessionId(row.live_session_id ?? null);
              liveRevisionRef.current = row.live_revision ?? 0;
              setLiveRevision(liveRevisionRef.current);
              if (signature === lastSavedRef.current) return;
              if (savingSignatureRef.current === signature) {
                lastSavedRef.current = signature;
                setProjects((previous) => previous.map((item) => item.id === row.id ? {
                  ...item, name: row.name, updated_at: row.updated_at,
                  live_revision: row.live_revision, live_session_id: row.live_session_id
                } : item));
                return;
              }
              if (JSON.stringify(documentRef.current) !== lastSavedRef.current) {
                setStatus("conflict");
                setError("Chegou uma alteração Live enquanto este editor tinha mudanças locais pendentes. Reabra o projeto para carregar a versão sincronizada.");
                return;
              }
              documentRef.current = incoming;
              lastSavedRef.current = signature;
              onOpenRef.current(incoming);
              setStatus("saved");
              setError(null);
              setProjects((previous) => previous.map((item) => item.id === row.id ? {
                ...item, name: row.name, updated_at: row.updated_at,
                live_revision: row.live_revision, live_session_id: row.live_session_id
              } : item));
            } catch (cause) {
              setStatus("error");
              setError(failureMessage(cause));
            }
          });
    };
    const channel = client.channel("roforge-ui-project-live-" + projectId)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "ui_projects", filter: "id=eq." + projectId }, refreshLive)
      .subscribe(status => { if (status === "SUBSCRIBED") refreshLive(); });
    return () => { void client.removeChannel(channel); };
  }, [user?.id, projectId]);

  const saveNow = useCallback(async (documentOverride?: UiDocument): Promise<boolean> => {
    if (savePromiseRef.current) {
      const completed = await savePromiseRef.current;
      if (!completed) return false;
      if (documentOverride && JSON.stringify(documentOverride) !== lastSavedRef.current) return saveNow(documentOverride);
      return true;
    }
    const currentUser = userRef.current;
    const currentDoc = documentOverride ?? documentRef.current;
    const currentId = projectIdRef.current;
    if (!currentUser) {
      setError("Entre com Google para salvar na nuvem.");
      return false;
    }
    const signature = JSON.stringify(currentDoc);
    if (currentId && signature === lastSavedRef.current) return true;
    savingSignatureRef.current = signature;
    const task = (async (): Promise<boolean> => {
      setError(null);
      setStatus("saving");
      try {
        const payload = cloudProjectPayload(currentDoc);
        const client = supabaseBrowser();
        let data: ProjectSummary | null = null;
        if (currentId) {
          const { data: result, error: saveError } = await client.rpc("save_live_ui_project", {
            p_id: currentId, p_expected_revision: liveRevisionRef.current, p_document: payload.document_json
          });
          if (saveError) {
            if (saveError.message.includes("LIVE_REVISION_CONFLICT")) {
              setStatus("conflict");
              throw new Error("Conflito Live: outro lado alterou este projeto. Reabra o projeto para carregar a versao mais recente.");
            }
            throw saveError;
          }
          const rows = Array.isArray(result) ? result as Array<{ saved_revision: number }> : [];
          liveRevisionRef.current = Number(rows[0]?.saved_revision ?? liveRevisionRef.current + 1);
          setLiveRevision(liveRevisionRef.current);
          const { data: savedRow, error: readError } = await client.from("ui_projects")
            .select("id,name,updated_at,live_revision,live_session_id").eq("id", currentId).single();
          if (readError) throw readError;
          data = savedRow as ProjectSummary;
          setLiveSessionId(data.live_session_id ?? null);
        } else {
          const { data: savedRow, error: queryError } = await client.from("ui_projects")
            .insert({ ...payload, owner_id: currentUser.id })
            .select("id,name,updated_at,live_revision,live_session_id").single();
          if (queryError) throw queryError;
          data = savedRow as ProjectSummary;
          liveRevisionRef.current = data.live_revision ?? 0;
          setLiveRevision(liveRevisionRef.current);
        }
        if (!data) throw new Error("O projeto n\u00e3o retornou ap\u00f3s o salvamento.");
        const saved = data as ProjectSummary;
        lastSavedRef.current = signature;
        projectIdRef.current = saved.id;
        setProjectId(saved.id);
        setProjects((previous) => [saved, ...previous.filter((item) => item.id !== saved.id)]
          .sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 100));
        if (documentRef.current === currentDoc) {
          setStatus("saved");
        } else {
          setStatus("pending");
          window.setTimeout(() => {
            if (projectIdRef.current === saved.id) void saveNow();
          }, 1100);
        }
        return true;
      } catch (cause) {
        const message = failureMessage(cause);
        setError(message);
        setStatus(message.includes("Conflito Live") || message.includes("LIVE_REVISION_CONFLICT") ? "conflict" : "error");
        return false;
      }
    })();
    savePromiseRef.current = task;
    try { return await task; }
    finally {
      savePromiseRef.current = null;
      if (savingSignatureRef.current === signature) savingSignatureRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!user || !projectId) return;
    if (JSON.stringify(document) === lastSavedRef.current) return;
    setStatus("pending");
    const timeout = window.setTimeout(() => { void saveNow(); }, liveSessionId ? 500 : 1800);
    return () => window.clearTimeout(timeout);
  }, [document, projectId, user, saveNow, liveSessionId]);

  const flushBeforeSwitch = useCallback(async () => {
    const currentId = projectIdRef.current;
    if (currentId && JSON.stringify(documentRef.current) !== lastSavedRef.current) {
      if (!await saveNow()) return false;
      // An edit may have occurred during the request; don't discard it.
      if (JSON.stringify(documentRef.current) !== lastSavedRef.current && !await saveNow()) return false;
      return JSON.stringify(documentRef.current) === lastSavedRef.current;
    }
    if (!currentId && !sameDocument(documentRef.current, createDefaultDocument())) {
      return window.confirm("O projeto local ainda não foi salvo. Deseja descartá-lo?");
    }
    return true;
  }, [saveNow]);

  const openProject = useCallback(async (id: string) => {
    if (!userRef.current || !id || id === projectIdRef.current) return;
    if (!await flushBeforeSwitch()) return;
    setStatus("loading");
    setError(null);
    const { data, error: queryError } = await supabaseBrowser().from("ui_projects")
          .select("id,name,updated_at,document_json,live_revision,live_session_id,live_origin").eq("id", id)
      .eq("owner_id", userRef.current.id).single();
    if (queryError) { setError(queryError.message); setStatus("error"); return; }
    try {
      const saved = data as ProjectRow;
      const opened = parseCloudDocument(saved.document_json);
      documentRef.current = opened;
      onOpenRef.current(opened);
      projectIdRef.current = saved.id;
      liveRevisionRef.current = saved.live_revision ?? 0;
      setLiveRevision(liveRevisionRef.current);
      setLiveSessionId(saved.live_session_id ?? null);
      lastSavedRef.current = JSON.stringify(opened);
      setProjectId(saved.id);
      setStatus("saved");
    } catch (cause) {
      setError(failureMessage(cause));
      setStatus("error");
    }
  }, [flushBeforeSwitch]);

  const reloadProject = useCallback(async () => {
    const id = projectIdRef.current;
    const currentUser = userRef.current;
    if (!id || !currentUser) return;
    setStatus("loading");
    setError(null);
    const { data, error: queryError } = await supabaseBrowser().from("ui_projects")
      .select("id,name,updated_at,document_json,live_revision,live_session_id,live_origin")
      .eq("id", id).eq("owner_id", currentUser.id).single();
    if (queryError) { setError(queryError.message); setStatus("error"); return; }
    try {
      const row = data as ProjectRow;
      const incoming = parseCloudDocument(row.document_json);
      documentRef.current = incoming;
      onOpenRef.current(incoming);
      lastSavedRef.current = JSON.stringify(incoming);
      liveRevisionRef.current = row.live_revision ?? 0;
      setLiveRevision(liveRevisionRef.current);
      setLiveSessionId(row.live_session_id ?? null);
      setProjects((previous) => previous.map((item) => item.id === row.id ? {
        ...item, name: row.name, updated_at: row.updated_at,
        live_revision: row.live_revision, live_session_id: row.live_session_id
      } : item));
      setStatus("saved");
    } catch (cause) {
      setError(failureMessage(cause));
      setStatus("error");
    }
  }, []);

  const newProject = useCallback(async () => {
    if (!await flushBeforeSwitch()) return;
    const blank = createDefaultDocument();
    documentRef.current = blank;
    onOpenRef.current(blank);
    projectIdRef.current = null;
    liveRevisionRef.current = 0;
    setLiveRevision(0);
    setLiveSessionId(null);
    lastSavedRef.current = null;
    setProjectId(null);
    setStatus("local");
    setError(null);
  }, [flushBeforeSwitch]);

  const deleteProject = useCallback(async () => {
    const currentId = projectIdRef.current;
    const currentUser = userRef.current;
    if (!currentId || !currentUser ||
      !window.confirm("Excluir este projeto da nuvem permanentemente?")) return;
    const { error: queryError } = await supabaseBrowser().from("ui_projects")
      .delete().eq("id", currentId).eq("owner_id", currentUser.id);
    if (queryError) { setError(queryError.message); setStatus("error"); return; }
    setProjects((previous) => previous.filter((item) => item.id !== currentId));
    const blank = createDefaultDocument();
    documentRef.current = blank;
    onOpenRef.current(blank);
    projectIdRef.current = null;
    liveRevisionRef.current = 0;
    setLiveRevision(0);
    setLiveSessionId(null);
    lastSavedRef.current = null;
    setProjectId(null);
    setError(null);
    setStatus("local");
  }, []);

  return {
    user, authLoading, projects, projectId, live: Boolean(liveSessionId), liveSessionId, liveRevision, status, error, listLoading,
    saveNow, openProject, reloadProject, newProject, deleteProject,
    statusLabel: status === "local" ? "Local" : status === "loading" ? "Abrindo…"
      : status === "pending" ? "Pendente" : status === "saving" ? "Salvando…"
      : status === "saved" ? (liveSessionId ? "Live sincronizado" : "Salvo na nuvem")
      : status === "conflict" ? "Conflito Live" : "Erro ao salvar"
  };
}
