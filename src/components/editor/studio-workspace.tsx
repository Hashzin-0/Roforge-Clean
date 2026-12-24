"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Layers3, PanelsTopLeft, ScanLine } from "lucide-react";
import VisualEditor from "./visual-editor";
import { TextureStudio } from "../engine/texture-studio";
import { HalftoneStudio } from "../engine/halftone-studio";
import type { UiDocument } from "@/lib/ui/schema";

type StudioMode = "interfaces" | "halftone" | "texture";

/** Workspaces stay mounted so switching tools preserves the current work. */
export function StudioWorkspace({ initialMode = "interfaces", initialDocument, initialSelectedId }: {
  initialMode?: StudioMode;
  initialDocument?: UiDocument;
  initialSelectedId?: string;
}) {
  const [mode, setMode] = useState<StudioMode>(initialMode);
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setHost(window.document.getElementById("studio-mode-controls"));
    const restore = () => {
      const tab = new URL(window.location.href).searchParams.get("tab");
      setMode(tab === "halftone" || tab === "texture" ? tab : "interfaces");
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  const selectMode = (next: StudioMode) => {
    if (next === mode) return;
    setMode(next);
    const url = new URL(window.location.href);
    if (url.pathname.startsWith("/engines")) {
      url.searchParams.set("tab", next);
      window.history.pushState(null, "", url);
    }
  };
  const selector = <div className="studio-mode-switch" role="group" aria-label="Funcionalidade do estúdio">
    {([{ id: "interfaces", label: "Interfaces", Icon: PanelsTopLeft }, { id: "halftone", label: "Halftone", Icon: ScanLine }, { id: "texture", label: "Texture", Icon: Layers3 }] as const).map(({ id, label, Icon }) =>
      <button key={id} type="button" aria-pressed={mode === id} onClick={() => selectMode(id)}><Icon size={15}/>{label}</button>)}
  </div>;
  return <div className="studio-workspace" data-mode={mode}>
    {host ? createPortal(selector, host) : selector}
    <div className="studio-mode-pane" hidden={mode !== "interfaces"}>
      <VisualEditor initialDocument={initialDocument} initialSelectedId={initialSelectedId}/>
    </div>
    <div className="studio-mode-pane" hidden={mode !== "halftone"}>
      <HalftoneStudio active={mode==="halftone"} onImport={() => {
        selectMode("interfaces");
        window.dispatchEvent(new Event("roforge:import-halftone"));
      }}/>
    </div>
    <div className="studio-mode-pane" hidden={mode !== "texture"}>
      <TextureStudio active={mode==="texture"} onImport={dataUrl => {
        sessionStorage.setItem("roforge-texture-import", dataUrl);
        selectMode("interfaces");
        window.dispatchEvent(new Event("roforge:import-texture"));
      }}/>
    </div>
  </div>;
}
