"use client";
import {FloatingField} from "@/components/ui/floating-field";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowDownToLine, Check, Code2, Copy, FileArchive, FileCode2, FileBox, X } from "lucide-react";
import type { UiDocument } from "@/lib/ui/schema";
import { exportRbxmx, type RbxmxExportMode } from "@/lib/ui/rbxmx-export";
import { exportRbxmBinary } from "@/lib/ui/rbxm-binary";
import { exportFbx } from "@/lib/ui/fbx-export";
import { studioExportDocument, type StudioExportTarget } from "@/lib/ui/studio-export";

export type ExportFormat = "rbxm" | "rbxmx" | "fbx" | "studio";
type Props = { document: UiDocument; initialTarget?: StudioExportTarget; onClose: () => void };
const formats: Array<{ id: ExportFormat; label: string; description: string; disabled?: boolean }> = [
  { id: "rbxm", label: "RBXM", description: "Modelo Roblox binário" },
  { id: "rbxmx", label: "RBXMX", description: "Modelo Roblox XML" },
  { id: "fbx", label: "FBX", description: "Geometria 3D" },
  { id: "studio", label: "Roblox Studio", description: "Importação direta", disabled: true }
];
function safeName(name: string): string {
  return name.normalize("NFKD").replace(/[^A-Za-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 70) || "RoforgePackage";
}
function save(bytes: BlobPart, name: string, mime: string) {
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Give the browser time to resolve the download before releasing the URL.
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function feedbackSound() {
  try {
    const Context = window.AudioContext;
    if (!Context) return;
    const context = new Context();
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(560, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(740, context.currentTime + 0.07);
    volume.gain.setValueAtTime(0.012, context.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.085);
    oscillator.connect(volume); volume.connect(context.destination);
    oscillator.start(); oscillator.stop(context.currentTime + 0.09);
    oscillator.onended = () => { void context.close(); };
  } catch { /* Audio feedback is optional and must never block export. */ }
}
export function ExportDialog({ document, initialTarget = "2d", onClose }: Props) {
  const [target, setTarget] = useState<StudioExportTarget>(initialTarget);
  const [mounted, setMounted] = useState(false);
  const [format, setFormat] = useState<ExportFormat>("rbxmx");
  const [mode, setMode] = useState<RbxmxExportMode>("static");
  const [fileName, setFileName] = useState(safeName(document.name));
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [lastXml, setLastXml] = useState("");
  const titleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    setMounted(true);
    const previous = documentGlobalOverflow();
    window.document.body.style.overflow = "hidden";
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", escape);
    return () => {
      window.document.body.style.overflow = previous;
      window.removeEventListener("keydown", escape);
    };
  }, []);
  function documentGlobalOverflow(): string { return window.document.body.style.overflow; }
  useEffect(() => {
    if (!mounted) return;
    titleRef.current?.focus();
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const modal = window.document.querySelector<HTMLElement>(".roforge-export-sheet");
      const controls = Array.from(modal?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])') ?? []);
      if (!controls.length) return;
      const first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && window.document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && window.document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", trapFocus);
    return () => window.removeEventListener("keydown", trapFocus);
  }, [mounted]);
  const run = async (copy = false) => {
    if (format === "studio" || busy) return;
    setError(""); setStatus("Preparando arquivo…"); setWarnings([]); setBusy(true);
    // Allow the progress indicator to paint before large documents are serialized.
    if (!copy) await new Promise<void>(resolve => window.requestAnimationFrame(() => resolve()));
    try {
      const name = safeName(fileName);
      if (format === "fbx") {
        if (copy) throw new Error("O formato FBX é binário e não pode ser copiado como texto.");
        const result = exportFbx(studioExportDocument(document, "3d"));
        save(new Uint8Array(result.data).buffer, name + ".fbx", "application/octet-stream");
        setWarnings(result.warnings);
      } else {
        const result = exportRbxmx(studioExportDocument(document, target), mode);
        setWarnings(result.warnings);
        if (copy) {
          await navigator.clipboard.writeText(result.xml);
          setLastXml(result.xml);
          setStatus("XML copiado para a área de transferência");
        } else if (format === "rbxm") {
          const binary = exportRbxmBinary(result.xml);
          save(new Uint8Array(binary).buffer, name + ".rbxm", "application/octet-stream");
        } else {
          save(result.xml, name + ".rbxmx", "application/xml");
          setLastXml(result.xml);
        }
      }
      if (!copy) setStatus("Download iniciado com sucesso");
      feedbackSound();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível exportar este documento.");
      setStatus("");
    } finally {
      setBusy(false);
    }
  };
  if (!mounted) return null;
  return createPortal(
    <div className="roforge-export-overlay" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="roforge-export-sheet" role="dialog" aria-modal="true" aria-labelledby="roforge-export-title">
        <header className="roforge-export-heading">
          <div><h2 id="roforge-export-title">Exportar projeto</h2><p>Selecione o formato do arquivo</p></div>
          <button ref={titleRef} type="button" className="roforge-export-close" onClick={onClose} aria-label="Fechar exportação"><X size={18}/></button>
        </header>
        <div className="roforge-export-body">
          <FloatingField label="Nome do arquivo" shellClassName="roforge-export-field" value={fileName} maxLength={80} onChange={event => setFileName(event.target.value)} aria-label="Nome do arquivo"/>
          {format !== "fbx" && <fieldset className="roforge-export-mode">
            <legend>Estrutura Roblox</legend>
            <label><input type="radio" checked={target === "2d"} onChange={() => setTarget("2d")} disabled={busy}/> 2D · ScreenGui</label>
            <label><input type="radio" checked={target === "3d"} onChange={() => setTarget("3d")} disabled={busy}/> 3D · Part, SurfaceGui e câmera</label>
            {target === "2d" && Boolean(document.spatialParts?.length) && <p className="roforge-export-caveat">Parts secundárias ficam fora da exportação 2D. Use 3D para incluí-las.</p>}
          </fieldset>}
          <div className="roforge-export-format-grid" role="group" aria-label="Formato da exportação">
            {formats.map(option => (
              <button type="button" key={option.id} disabled={option.disabled || busy}
                aria-pressed={format === option.id}
                className={"roforge-export-format" + (format === option.id ? " is-selected" : "")}
                onClick={() => { setFormat(option.id); setWarnings([]); setError(""); setStatus(""); }}>
                <span className="roforge-export-format-icon">
                  {option.id === "rbxm" ? <FileBox size={20}/> :
                   option.id === "rbxmx" ? <FileCode2 size={20}/> :
                   option.id === "fbx" ? <FileArchive size={20}/> : <Code2 size={20}/>}
                </span>
                <strong>{option.label}</strong><small>{option.description}</small>
                {option.disabled ? <em>Em breve</em> : null}
              </button>
            ))}
          </div>
          {format !== "fbx" ? (
            <fieldset className="roforge-export-mode">
              <legend>Modo de exportação</legend>
              <label><input type="radio" checked={mode === "static"} onChange={() => setMode("static")} disabled={busy}/> UI nativa + scripts</label>
              <label><input type="radio" checked={mode === "scripted"} onChange={() => setMode("scripted")} disabled={busy}/> Construir via Luau</label>
            </fieldset>
          ) : (
            <p className="roforge-export-caveat">FBX exporta as Parts como malhas 3D. Para interfaces 2D, cria um plano sem textura. Componentes Roblox e Luau não são incluídos.</p>
          )}
          {format !== "fbx" && <p className="roforge-export-caveat">O pacote preserva os componentes e scripts suportados; siga o manifesto para instalar as pastas nos serviços do Roblox Studio.</p>}
          {error && <p className="roforge-export-error" role="alert">{error}</p>}
          {status && <p className="roforge-export-status" role="status"><Check size={15}/>{status}</p>}
          {warnings.length > 0 && <details className="roforge-export-warnings" open>
            <summary>{warnings.length} observação(ões) sobre compatibilidade</summary>
            <ul>{warnings.slice(0, 20).map((warning, index) => <li key={index}>{warning}</li>)}</ul>
          </details>}
        </div>
        <footer className="roforge-export-footer">
          <button type="button" onClick={onClose} disabled={busy}>Cancelar</button>
          {format === "rbxmx" && <button type="button" onClick={() => void run(true)} disabled={busy} title={lastXml ? "Copiar novamente" : "Copiar código XML"}>
            <Copy size={15}/> Copiar XML</button>}
          <button className="roforge-export-submit" type="button" disabled={busy || format === "studio"} onClick={() => void run()}>
            <ArrowDownToLine size={16}/> {busy ? "Exportando…" : "Exportar"}
          </button>
        </footer>
      </section>
    </div>,
    window.document.body
  );
}
