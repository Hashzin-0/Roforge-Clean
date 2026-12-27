"use client";
import {FloatingField} from "@/components/ui/floating-field";

import { useEffect, useRef, useState } from "react";
import { addBrushPathPoint, chooseBrushPreset, createSampler, detectBrushCells, orientBrushObject, sampleBrush, stepBrushVariant, type BrushPoint, type BrushSettings, type BrushStamp } from "@/lib/brush/engine";
import { BRUSH_BEHAVIOR, BRUSH_BEHAVIOR_TIP, BRUSH_PRESETS, brushVariantName, selectedBrushVariants, type BrushPresetId, type BuiltinBrushId } from "@/lib/brush/presets";
import { drawChain } from "@/lib/brush/chain";
import { drawTrim } from "@/lib/brush/trim";
import { drawPaintLine, drawPatternFill, drawLightningPath } from "@/lib/brush/composition";
import { drawBrushStamp } from "@/lib/brush/render";
import { drawBrushPreview } from "@/lib/brush/preview";
import type { UploadedImageAsset } from "@/lib/ui/schema";
import styles from "./smart-brush.module.css";

export type BrushVariant = { id: string; name: string; data: string };
export type BrushBounds = { left: number; top: number; width: number; height: number };
type PanelProps = {
  settings: BrushSettings; onChange: (settings: BrushSettings) => void;
  variants: BrushVariant[]; onVariants: (variants: BrushVariant[]) => void;
  active: boolean; onActive: (active: boolean) => void;
};
const STORAGE = "roforge.brushes.v1";
export function loadBrushes(): BrushVariant[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((v): v is BrushVariant => Boolean(v && typeof v.id === "string" && typeof v.name === "string" &&
      typeof v.data === "string" && /^data:image\/png;base64,[A-Za-z0-9+/]*={0,2}$/.test(v.data))).slice(0, 32);
  } catch { return []; }
}
export function saveBrushes(variants: BrushVariant[]) {
  localStorage.setItem(STORAGE, JSON.stringify(variants));
}
async function importVariants(files: FileList, columns: number, rows: number): Promise<BrushVariant[]> {
  const result: BrushVariant[] = [];
  for (const file of Array.from(files).slice(0, 16)) {
    if (file.size > 8 * 1024 * 1024) throw new Error("Cada imagem deve ter até 8 MB.");
    const bitmap = await createImageBitmap(file).catch(() => { throw new Error("Não foi possível decodificar a imagem."); });
    try {
      if (bitmap.width > 8192 || bitmap.height > 8192) throw new Error("Dimensões máximas de 8192 px.");
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Canvas indisponível.");
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const alpha = new Uint8ClampedArray(canvas.width * canvas.height);
      for (let i = 0; i < alpha.length; i++) alpha[i] = rgba[i * 4 + 3];
      const cells = columns > 0 && rows > 0
        ? Array.from({ length: columns * rows }, (_, i) => {
            const x = Math.floor(i % columns * canvas.width / columns), y = Math.floor(Math.floor(i / columns) * canvas.height / rows);
            return { x, y, width: Math.floor((i % columns + 1) * canvas.width / columns) - x,
              height: Math.floor((Math.floor(i / columns) + 1) * canvas.height / rows) - y };
          })
        : detectBrushCells(alpha, canvas.width, canvas.height);
      for (const cell of cells) {
        if (!cell.width || !cell.height) continue;
        const stamp = document.createElement("canvas");
        const ratio = Math.min(1, 256 / Math.max(cell.width, cell.height));
        stamp.width = Math.max(1, Math.round(cell.width * ratio));
        stamp.height = Math.max(1, Math.round(cell.height * ratio));
        const sc = stamp.getContext("2d");
        if (!sc) continue;
        sc.drawImage(canvas, cell.x, cell.y, cell.width, cell.height, 0, 0, stamp.width, stamp.height);
        result.push({ id: crypto.randomUUID(), name: file.name.replace(/\.[^.]+$/, "") + " " + (result.length + 1), data: stamp.toDataURL("image/png") });
        if (result.length >= 32) return result;
      }
    } finally { bitmap.close(); }
  }
  return result;
}
function BrushThumbnail({ preset, variant = 0, color }: { preset: BuiltinBrushId; variant?: number; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0,0,48,48); drawBrushPreview(ctx,preset,variant,color);
  }, [preset,variant,color]);
  return <canvas ref={ref} width={48} height={48} aria-hidden="true" />;
}

export function BrushQuickControls({ settings, variants, onChange, floating = false }: {
  settings: BrushSettings; variants: BrushVariant[]; onChange: (settings: BrushSettings) => void; floating?: boolean;
}) {
  const available = selectedBrushVariants(settings.selectedVariants, settings.preset === "custom" ? variants.length : 5);
  const index = available.includes(settings.activeVariant) ? available.indexOf(settings.activeVariant) : 0;
  const step = (direction: number) => {
    if (!available.length) return;
    onChange(stepBrushVariant(settings, settings.preset === "custom" ? variants.length : 5, direction));
  };
  return <div className={styles.quick + (floating ? " " + styles.floating : "")} role="group" aria-label="Alternância de pincéis">
    <button type="button" title="Variação anterior ([)" aria-label="Variação anterior" onClick={() => step(-1)}>‹</button>
    <span aria-live="polite">{settings.autoAlternate ? "Auto" : (index + 1) + "/" + available.length}</span>
    <button type="button" title="Próxima variação (])" aria-label="Próxima variação" onClick={() => step(1)}>›</button>
    <button type="button" aria-pressed={settings.autoAlternate} title="Alternância automática (A)"
      onClick={() => onChange({ ...settings, autoAlternate: !settings.autoAlternate })}>Auto</button>
  </div>;
}

export function SmartBrushPanel({ settings, onChange, variants, onVariants, active, onActive }: PanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [columns, setColumns] = useState(0);
  const [rows, setRows] = useState(0);
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState("Todos");
  const [multi, setMulti] = useState(false);
  const [query, setQuery] = useState("");
  const count = settings.preset === "custom" ? variants.length : 5;
  const selected = selectedBrushVariants(settings.selectedVariants, count);
  const behavior = BRUSH_BEHAVIOR[settings.preset];
  const selectPreset = (preset: BrushPresetId) => {
    setMulti(false); onChange(chooseBrushPreset(settings,preset,variants.length));
  };
  const toggleVariant = (i: number) => {
    const next = !multi ? [i] : selected.includes(i) ? selected.filter(n => n !== i) : [...selected, i].sort((a,b) => a-b);
    if (!next.length) return;
    onChange({ ...settings, selectedVariants: next, activeVariant: next.includes(i) ? i : next.includes(settings.activeVariant) ? settings.activeVariant : next[0] });
  };
  const change = <K extends keyof BrushSettings>(key: K, value: BrushSettings[K]) => onChange({ ...settings, [key]: value });
  const slider = (label: string, key: "size" | "opacity" | "spacing" | "scatter" | "rotation" | "sizeJitter", min: number, max: number, step: number) =>
    <label className={styles.field}><span>{label} <output>{Number(settings[key].toFixed(2))}</output></span>
      <input type="range" min={min} max={max} step={step} value={settings[key]} onChange={e => change(key, Number(e.target.value))} /></label>;
  return <section className={styles.panel} aria-label="Configuração de brushes">
    <header><strong>Brushes</strong><button type="button" aria-pressed={active} onClick={() => onActive(!active)}>{active ? "Desativar" : "Pintar"}</button></header>
    <FloatingField label="Buscar pincel" shellClassName={styles.field} type="search" value={query} placeholder="Pena, corrente..." onChange={e => setQuery(e.target.value)}/>
    <div className={styles.categories} role="group" aria-label="Categorias de pincéis">
      {["Todos", "Pintura", "Ornamentos", "Natureza", "Efeitos", "Padrões"].map(name =>
        <button type="button" key={name} aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</button>)}
    </div>
    <div className={styles.presets}>
      {BRUSH_PRESETS.filter(([,name,group]) => (category === "Todos" || category === group) &&
        name.toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR"))).map(([id,name]) =>
        <button key={id} type="button" aria-pressed={settings.preset === id} onClick={() => selectPreset(id)}>
          <BrushThumbnail preset={id} color={settings.color} />{name}</button>)}
      {!!variants.length && <button type="button" aria-pressed={settings.preset === "custom"} onClick={() => selectPreset("custom")}>Importado</button>}
    </div>
    <p className={styles.behavior} role="note">{BRUSH_BEHAVIOR_TIP[behavior]}</p>
    <div className={styles.variantHeader}><strong>Variações · {selected.length}/{count}</strong>
      <div className={styles.selectionActions}>
        <button type="button" aria-pressed={!multi} onClick={() => {
          setMulti(false); onChange({ ...settings, selectedVariants: [selected.includes(settings.activeVariant) ? settings.activeVariant : selected[0] ?? 0] });
        }}>Uma</button>
        <button type="button" aria-pressed={multi} onClick={() => setMulti(true)}>Várias</button>
        <button type="button" onClick={() => { setMulti(true); onChange({ ...settings, selectedVariants: Array.from({length: count}, (_, i) => i) }); }}>Todas</button>
      </div>
    </div>
    <div className={styles.variantChoices}>
      {Array.from({length: count}, (_, i) => <button type="button" key={i} aria-pressed={selected.includes(i)}
        aria-label={"Variação " + (i+1)} title={settings.preset === "custom" ? variants[i]?.name : brushVariantName(settings.preset,i)}
        onClick={() => toggleVariant(i)}>
        {settings.preset === "custom" ? <img src={variants[i].data} alt="" /> :
          <BrushThumbnail preset={settings.preset} variant={i} color={settings.color} />}
        <small>{i+1}</small>
      </button>)}
    </div>
    <BrushQuickControls settings={settings} variants={variants} onChange={onChange} />
    <small>Atalhos · A alterna automático · [ e ] mudam a variação.</small>
    <label><input type="checkbox" checked={settings.autoAlternate} onChange={e => change("autoAlternate", e.target.checked)} /> Alternar automaticamente</label>
    {slider("Tamanho", "size", 4, 256, 1)}
    {slider("Opacidade", "opacity", 0.05, 1, 0.05)}
    <label className={styles.field}>Cor <input type="color" value={settings.color} onChange={e => change("color", e.target.value)} /></label>
    <label className={styles.import}>Importar imagens ou folhas
      <input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={async e => {
        const files = e.target.files; if (!files?.length) return;
        try {
          const added = await importVariants(files, columns, rows);
          if (!added.length) throw new Error("Nenhuma variação visível encontrada.");
          const next = [...variants, ...added].slice(-32);
          onVariants(next); setMulti(false); onChange(chooseBrushPreset(settings,"custom",next.length));
          setMessage(next.length < variants.length + added.length ? "Biblioteca limitada às 32 variações mais recentes." : added.length + " variações importadas.");
        } catch (error) { setMessage(error instanceof Error ? error.message : "Falha na importação."); }
        e.target.value = "";
      }} />
    </label>
    {variants.length > 0 && <div className={styles.variants}>{variants.map(v => <img key={v.id} src={v.data} alt={v.name} title={v.name} />)}
      <button type="button" onClick={() => { onVariants([]); if (settings.preset === "custom") selectPreset("soft"); }}>Limpar</button></div>}
    <p role="status" className={styles.status}>{message}</p>
    <button className={styles.expand} type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "Recolher opções" : "Opções avançadas"} {expanded ? "−" : "+"}</button>
    {expanded && <div className={styles.advanced}>
      {behavior === "texture" && <>{slider("Espaçamento", "spacing", 0.05, 2, 0.05)}
      {slider("Dispersão", "scatter", 0, 1, 0.05)}

      {slider("Variação de tamanho", "sizeJitter", 0, 0.9, 0.05)}
      <label><input type="checkbox" checked={settings.followStroke} onChange={e => change("followStroke", e.target.checked)} /> Seguir direção</label></>}
      {(behavior === "texture" || behavior === "object") && slider("Rotação", "rotation", -180, 180, 1)}
      <label><input type="checkbox" checked={settings.sound} onChange={e => change("sound", e.target.checked)} /> Feedback sonoro</label>
      <label><input type="checkbox" checked={settings.pressure} onChange={e => change("pressure", e.target.checked)} /> Pressão da caneta</label>
      {behavior === "texture" && <label>Aplicar variações <select value={settings.distribution} onChange={e => change("distribution", e.target.value as BrushSettings["distribution"])}>
        <option value="stroke">A cada pincelada</option><option value="stamp">A cada carimbo</option></select></label>}
      <label>Ordem <select value={settings.variation} onChange={e => change("variation", e.target.value as BrushSettings["variation"])}>
        <option value="cycle">Em sequência</option><option value="random">Aleatórias</option></select></label>
      <p>Grade de importação opcional. Deixe zero para detectar espaços transparentes.</p>
      <FloatingField label="Colunas" type="number" min={0} max={8} value={columns} onChange={e => setColumns(Math.min(8, Math.max(0, Math.floor(Number(e.target.value) || 0))))}/>
      <FloatingField label="Linhas" type="number" min={0} max={8} value={rows} onChange={e => setRows(Math.min(8, Math.max(0, Math.floor(Number(e.target.value) || 0))))}/>
    </div>}
  </section>;
}

let audio: AudioContext | undefined;
function brushFeedback() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume().catch(() => {});
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    const now = audio.currentTime;
    oscillator.type = "sine"; oscillator.frequency.setValueAtTime(460, now);
    oscillator.frequency.exponentialRampToValueAtTime(320, now + 0.065);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.025, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    oscillator.connect(gain); gain.connect(audio.destination);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    oscillator.start(now); oscillator.stop(now + 0.075);
  } catch { /* Audio is optional when unavailable. */ }
}

export function BrushSurface({ settings, variants, width = 960, height = 540, project, onStroke, nextStrokeIndex, onVariantUsed }: {
  settings: BrushSettings; variants: BrushVariant[]; width?: number; height?: number;
  project?: (x: number, y: number) => { x: number; y: number } | null;
  onStroke: (asset: UploadedImageAsset, bounds: BrushBounds) => void;
  nextStrokeIndex?: () => number; onVariantUsed?: (variant: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const images = useRef<HTMLImageElement[]>([]);
  const strokeIndex = useRef(0);
  const stroke = useRef<{ pointer: number; sampler: ReturnType<typeof createSampler>; settings: BrushSettings;
    points: BrushPoint[]; anchor: BrushStamp | null; frame: number | null } | null>(null);
  useEffect(() => () => {
    const run=stroke.current;if(run?.frame != null)cancelAnimationFrame(run.frame);
    stroke.current=null;
  }, []);
  useEffect(() => {
    images.current = variants.map(v => { const image = new Image(); image.src = v.data; return image; });
  }, [variants]);
  const point = (event: { clientX: number; clientY: number; pressure: number; pointerType: string }) => {
    const rect = canvas.current?.getBoundingClientRect();
    if (!rect?.width || !rect.height) return null;
    const p = project ? project(event.clientX, event.clientY) : {
      x: (event.clientX - rect.left) / rect.width * width, y: (event.clientY - rect.top) / rect.height * height
    };
    if (!p || p.x < 0 || p.y < 0 || p.x > width || p.y > height) return null;
    return { ...p, pressure: event.pointerType === "pen" ? Math.max(0.01, event.pressure) : 1 };
  };
  const recompose = (run: NonNullable<typeof stroke.current>, ctx: CanvasRenderingContext2D) => {
    const {settings:cfg,anchor}=run;
    const points=cfg.pressure?run.points:run.points.map(p=>({...p,pressure:1}));
    if(!anchor || !points.length)return;
    const last=points[points.length-1], behavior=BRUSH_BEHAVIOR[cfg.preset];
    ctx.clearRect(0,0,width,height);
    switch (behavior) {
      case "object": drawBrushStamp(ctx,orientBrushObject(anchor,last,cfg.preset),cfg,images.current); break;
      case "chain": drawChain(ctx,points,cfg.size,anchor.variant,cfg.color,cfg.opacity); break;
      case "line": drawPaintLine(ctx,points,cfg,anchor.variant); break;
      case "fill": drawPatternFill(ctx,points[0],last,cfg,anchor.variant,width,height); break;
      case "lightning": drawLightningPath(ctx,points,cfg,anchor.variant); break;
      case "trim":
        if(cfg.preset==="rope"||cfg.preset==="stitch"||cfg.preset==="ribbon"||cfg.preset==="lace"||cfg.preset==="circuit")
          drawTrim(ctx,cfg.preset,points,cfg.size,anchor.variant,cfg.color,cfg.opacity);
        break;
    }
  };
  const paint = (p: BrushPoint) => {
    const current = stroke.current, ctx = canvas.current?.getContext("2d", { willReadFrequently: true });
    if (!current || !ctx) return;
    const behavior=BRUSH_BEHAVIOR[current.settings.preset];
    const count=current.settings.preset==="custom"?images.current.length:5;
    if(behavior==="texture"){
      for(const stamp of sampleBrush(current.sampler,p,current.settings,count))drawBrushStamp(ctx,stamp,current.settings,images.current);
      return;
    }
    if(!current.anchor){
      current.anchor=sampleBrush(current.sampler,p,current.settings,count)[0]??null;
      current.points.push(p);recompose(current,ctx);return;
    }
    if(behavior==="object"||behavior==="fill"){current.points.length=1;current.points.push(p);}
    else if(!addBrushPathPoint(current.points,p))return;
    if(current.frame===null)current.frame=requestAnimationFrame(()=>{
      current.frame=null;if(stroke.current===current)recompose(current,ctx);
    });
  };
  const finish = (pointer: number, cancel: boolean) => {
    if (stroke.current?.pointer !== pointer) return;
    const run=stroke.current, sound = run.settings.sound;
    if(run.frame!==null)cancelAnimationFrame(run.frame);
    stroke.current = null;
    const el = canvas.current, ctx = el?.getContext("2d", { willReadFrequently: true });
    if (!el || !ctx) return;
    if (!cancel) {
      if(BRUSH_BEHAVIOR[run.settings.preset]!=="texture")recompose(run,ctx);
      const data = ctx.getImageData(0, 0, width, height).data;
      let left = width, top = height, right = -1, bottom = -1;
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3]) {
        left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
      if (right >= left && bottom >= top) {
        const crop = document.createElement("canvas");
        crop.width = right - left + 1; crop.height = bottom - top + 1;
        crop.getContext("2d")?.drawImage(el, left, top, crop.width, crop.height, 0, 0, crop.width, crop.height);
        if (sound) brushFeedback();
        onStroke({ fileName: "Brush.png", mimeType: "image/png", dataUrl: crop.toDataURL("image/png") },
          { left, top, width: crop.width, height: crop.height });
      }
    }
    ctx.clearRect(0, 0, width, height);
  };
  return <canvas ref={canvas} width={width} height={height} className={styles.surface} aria-label="Área de pintura"
    onPointerDown={event => {
      if (event.button !== 0 || stroke.current || (settings.preset === "custom" && !images.current.some(i => i.complete && i.naturalWidth))) return;
      const p = point(event); if (!p) return;
      event.preventDefault(); event.stopPropagation();
      stroke.current = { pointer: event.pointerId, sampler: createSampler(Date.now(), nextStrokeIndex ? nextStrokeIndex() : strokeIndex.current++), settings: { ...settings }, points: [], anchor: null, frame: null };
      event.currentTarget.setPointerCapture(event.pointerId); paint(p);
      if (stroke.current?.sampler.chosen !== null && stroke.current?.sampler.chosen !== undefined)
        onVariantUsed?.(stroke.current.sampler.chosen);
    }}
    onPointerMove={event => {
      if (stroke.current?.pointer !== event.pointerId) return;
      event.stopPropagation();
      const events = event.nativeEvent.getCoalescedEvents?.() ?? [];
      for (const sample of events.length ? events : [event.nativeEvent]) {
        const p = point(sample); if (p) paint(p);
      }
    }}
    onPointerUp={event => { event.stopPropagation();
      if(stroke.current?.pointer===event.pointerId&&BRUSH_BEHAVIOR[stroke.current.settings.preset]!=="texture"){
        const p=point(event);
        const last=stroke.current.points.at(-1);
        if(p)paint(event.pointerType==="pen"&&last?{...p,pressure:last.pressure}:p);
      }
      finish(event.pointerId, false);
    }}
    onPointerCancel={event => finish(event.pointerId, true)}
    onLostPointerCapture={event => finish(event.pointerId, true)} />;
}
