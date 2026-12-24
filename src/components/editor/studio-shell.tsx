import Link from "next/link";
import { ArrowUpRight, Layers3 } from "lucide-react";
import type { ReactNode } from "react";

export function StudioShell({ children, preview = false }: { children: ReactNode; preview?: boolean }) {
  return <div className="studio-shell">
    <header className="studio-site-header">
      <Link href="/" className="studio-wordmark" aria-label="Roforge, início">ROFORGE<span>®</span></Link>
      <div id="studio-mode-controls"/><div id="studio-view-controls"/>
      <nav aria-label="Navegação do estúdio">
        <Link href="/catalogo">Biblioteca</Link>
        <details className="studio-engine-menu">
          <summary><Layers3 size={14}/> <span className="studio-engine-label">Motores</span></summary>
          <div>
            <Link className="studio-mobile-library" href="/catalogo">Biblioteca</Link>
            <Link href="/engines?tab=interfaces" aria-current="page">Interfaces</Link>
            <Link href="/engines?tab=editor">Editor de jogos</Link>
            <Link href="/engines?tab=geracao">Geração 3D</Link>
            <Link href={preview ? "/engines?tab=interfaces" : "/preview/editor"}>{preview ? "Abrir editor" : "Ver prévia"} <ArrowUpRight size={12}/></Link>
          </div>
        </details>
      </nav>
    </header>
    {children}
  </div>;
}
