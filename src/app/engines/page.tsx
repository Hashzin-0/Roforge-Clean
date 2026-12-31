import {Suspense} from "react";
import Link from "next/link";
import {StudioShell} from "@/components/editor/studio-shell";
import {StudioWorkspace} from "@/components/editor/studio-workspace";
import {EngineModePreview} from "@/components/engine/mode-preview";
import {EngineModeTabs} from "@/components/engine/mode-tabs";
import type {Metadata} from "next";
import {SeasonalEngineBrand} from "@/components/seasonal/seasonal-brand";
type EngineTab="interfaces"|"editor"|"geracao";
const map:Record<EngineTab,string>={interfaces:"",editor:"editor-jogo",geracao:"geracao-3d"};
type Props={searchParams:Promise<{tab?:string}>};
export async function generateMetadata({searchParams}:Props):Promise<Metadata>{const {tab}=await searchParams;return {title:(tab==="texture"?"Texture":tab==="halftone"?"Halftone":tab==="editor"?"Editor de jogos":tab==="geracao"?"Geração 3D":"Interfaces")+" — Engine Roforge"};}
export default async function EnginePage({searchParams}:Props){
 const {tab}=await searchParams;
 const selected:EngineTab=tab==="editor"||tab==="geracao"?tab:"interfaces";
 if(selected==="interfaces")return <StudioShell><div className="editor-route"><StudioWorkspace initialMode={tab==="halftone"||tab==="texture"?tab:"interfaces"}/></div></StudioShell>;
 return <div className="engine-mode-route"><main className="site-shell engine-mode-page"><div className="engine-mode-header"><SeasonalEngineBrand/><EngineModeTabs active={selected}/><Link href="/catalogo" className="engine-mode-catalog-link">Catálogo</Link></div><Suspense fallback={<p>Carregando modo…</p>}><EngineModePreview slug={map[selected]}/></Suspense></main></div>;
}
