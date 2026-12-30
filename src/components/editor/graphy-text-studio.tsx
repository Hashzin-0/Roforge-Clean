"use client";
import { useState } from "react";
import { GRAPHY_MATERIALS, type GraphyMaterialId } from "@/lib/ui/graphy-text-material";
import { downloadGraphyTextPng } from "@/lib/ui/graphy-text-png";
import { GraphyMaterialIdSchema } from "@/lib/ui/graphy-text-types";
import { GraphyMaterialSwatch } from "./graphy-material-text";
import { robloxEnumOptions } from "@/lib/ui/roblox-enums";
import type { UiNode } from "@/lib/ui/schema";

export function GraphyTextStudio({selected,onMaterial,onFont}:{selected:UiNode|undefined;onMaterial:(id:GraphyMaterialId|null)=>void;onFont:(font:string)=>void}) {
  const [category,setCategory]=useState("Todos");
  const [query,setQuery]=useState("");
  const isText=Boolean(selected && ["TextLabel","TextButton","TextBox"].includes(selected.className));
  const font=selected?.properties.Font;
  const currentFont=font && typeof font==="object" && font.type==="EnumItem" ? font.value : "Legacy";
  const fonts=robloxEnumOptions("Font").filter(name=>name!=="Unknown");
  const ids=GraphyMaterialIdSchema.options.filter(id=>(category==="Todos" || GRAPHY_MATERIALS[id].category===category) &&
    GRAPHY_MATERIALS[id].label.toLowerCase().includes(query.toLowerCase()));
  return <section className="graphy-text-studio" aria-label="Materiais de texto Graphy">
    <div className="roforge-panel-heading">Texto e materiais <span>{GraphyMaterialIdSchema.options.length}</span></div>
    {!isText && <p className="roforge-inspector-description">Selecione um TextLabel, TextButton ou TextBox para aplicar um estilo.</p>}
    <label className="graphy-font-label">Fonte
      <select aria-label="Fonte Graphy" disabled={!isText} value={currentFont} onChange={event=>onFont(event.target.value)}>
        {!fonts.includes(currentFont) && <option value={currentFont}>{currentFont}</option>}
        {fonts.map(name=><option key={name} value={name}>{name}</option>)}
      </select>
    </label>
    <div className="graphy-material-categories" aria-label="Categorias">
      {["Todos","Metal","Energia","Cristal","Cor","Natureza"].map(item=><button key={item} type="button" aria-pressed={category===item} onClick={()=>setCategory(item)}>{item}</button>)}
    </div>
    <input className="graphy-material-search" aria-label="Buscar material" placeholder="Buscar material" value={query} onChange={event=>setQuery(event.target.value)}/>
    <div className="graphy-material-grid">
      {ids.map(id=><button key={id} type="button" disabled={!isText} aria-label={"Aplicar "+GRAPHY_MATERIALS[id].label}
        aria-pressed={selected?.editorData?.graphyText?.material===id} onClick={()=>onMaterial(id)}>
        <GraphyMaterialSwatch id={id} font={currentFont}/>
        <small>{GRAPHY_MATERIALS[id].category}</small>
      </button>)}
    </div>
    {!ids.length && <p className="roforge-inspector-description">Nenhum material encontrado.</p>}
    {selected?.editorData?.graphyText && <>
      <button type="button" className="roforge-image-import" onClick={()=>{
        const value=selected.properties.Text;
        downloadGraphyTextPng(typeof value==="string"?value:selected.name,currentFont,selected.editorData!.graphyText!.material);
      }}>Baixar textura PNG</button>
      <button type="button" className="roforge-image-import" onClick={()=>onMaterial(null)}>Remover material</button>
    </>}
    <p className="roforge-inspector-description">A prévia e o PNG usam a mesma textura transparente. No Roblox, o texto nativo mantém gradiente e contorno simplificados; para reproduzir o material, importe o PNG como imagem.</p>
  </section>;
}
