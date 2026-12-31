import Link from "next/link";
import { ArrowUpRight, Layers3 } from "lucide-react";
import type { ReactNode } from "react";
import {SeasonalBrand} from "@/components/seasonal/seasonal-brand";

export function StudioShell({ children, preview = false }: { children: ReactNode; preview?: boolean }) {
  return <div className="studio-shell">
    <header className="studio-site-header">
      <SeasonalBrand><Link href="/" className="studio-wordmark" aria-label="Roforge, início">ROFORGE<span>®</span></Link></SeasonalBrand>
      <div id="studio-mode-controls"/><div id="studio-view-controls"/>
      <nav aria-label="Navegação do estúdio">
        <details className="studio-engine-menu">
          <summary><Layers3 size={14}/> <span className="studio-engine-label">Motores</span></summary>
          <div>
            <Link href="/engines?tab=interfaces" aria-current="page">Interfaces</Link>
            <Link href="/engines?tab=editor">Editor de jogos</Link>
            <Link href="/engines?tab=geracao">Geração 3D</Link>
            <Link href={preview ? "/engines?tab=interfaces" : "/preview/editor"}>{preview ? "Abrir editor" : "Ver prévia"} <ArrowUpRight size={12}/></Link>
          </div>
        </details>
        <Link href="/catalogo" className="studio-catalog-link">Catálogo</Link>
      </nav>
    </header>
    {children}
  </div>;
}
