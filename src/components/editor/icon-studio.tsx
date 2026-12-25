"use client";
import {FloatingField} from "@/components/ui/floating-field";

import { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { iconPalettes, simulatorIcons, simulatorIconSvg, simulatorIconFile, type IconPalette, type SimulatorIconId } from "@/lib/ui/simulator-icons";

export function IconStudio({ onImage }: { onImage: (file: File) => Promise<void> }) {
  const [selected, setSelected] = useState<SimulatorIconId>("coin");
  const [palette, setPalette] = useState<IconPalette>("classic");
  const [outline, setOutline] = useState(4);
  const [size, setSize] = useState(512);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const categories = ["Todas", ...new Set(simulatorIcons.map(icon => icon[2]))];
  const filtered = useMemo(() => simulatorIcons.filter(([, name, group]) =>
    (category === "Todas" || group === category) && (name + " " + group).toLowerCase().includes(query.toLowerCase())), [category, query]);
  const insert = async () => {
    setBusy(true); setMessage(""); setError(false);
    try { await onImage(await simulatorIconFile(selected, palette, outline, size)); setMessage("Ícone inserido no canvas."); }
    catch (err) { setError(true); setMessage(err instanceof Error ? err.message : "Falha ao inserir."); }
    finally { setBusy(false); }
  };
  return <section className="studio-icon-engine">
    <div className="roforge-panel-heading">Icon <span>{simulatorIcons.length}</span></div>
    <p>Ícones para jogos simuladores Roblox.</p>
    <FloatingField label="Buscar ícone..." shellClassName="roforge-search" leading={<Search size={14}/>} value={query} onChange={e => setQuery(e.target.value)}/>
    <label>Categoria<select value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
    <div className="studio-icon-gallery">{filtered.map(([id, name]) => <button type="button" key={id} aria-pressed={selected === id} onClick={() => { setSelected(id); setMessage(""); }}>
      {/* SVG is generated exclusively from the local, fixed illustration library. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" src={"data:image/svg+xml," + encodeURIComponent(simulatorIconSvg(id, palette, outline))}/><span>{name}</span>
    </button>)}</div>
    {!filtered.length && <p>Nenhum ícone encontrado.</p>}
    <label>Paleta<select value={palette} onChange={e => setPalette(e.target.value as IconPalette)}>{Object.entries(iconPalettes).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}</select></label>
    <label>Contorno · {outline}<input type="range" min="1" max="7" value={outline} onChange={e => setOutline(Number(e.target.value))}/></label>
    <label>Resolução<select value={size} onChange={e => setSize(Number(e.target.value))}>{[128,256,512,1024].map(n => <option key={n} value={n}>{n} × {n}</option>)}</select></label>
    <button type="button" className="roforge-image-import" disabled={busy} onClick={() => void insert()}><Download size={14}/> {busy ? "Gerando…" : "Inserir ícone"}</button>
    {message && <p role={error ? "alert" : "status"} className={error ? "roforge-image-error" : "studio-community-note"}>{message}</p>}
  </section>;
}
