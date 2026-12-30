"use client";
import { useState } from "react";
import { GRAPHY_MATERIALS, type GraphyMaterialId } from "@/lib/ui/graphy-text-material";
import { downloadGraphyTextPng } from "@/lib/ui/graphy-text-png";
import { GRAPHY_BASE_IDS, GRAPHY_VARIANT_SLOTS, graphyVariantId, splitGraphyMaterial } from "@/lib/ui/graphy-text-types";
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
  const chosen=selected?.editorData?.graphyText?.material;
  const chosenBase=chosen?splitGraphyMaterial(chosen).base:undefined;
  const normalize=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
  const term=normalize(query);
  const ids=GRAPHY_BASE_IDS.filter(id=>(category==="Todos" || GRAPHY_MATERIALS[id].category===category) &&
    [id,...GRAPHY_VARIANT_SLOTS.map(slot=>graphyVariantId(id,slot))]
      .some(material=>normalize(GRAPHY_MATERIALS[material].label).includes(term)));
  return <section className="graphy-text-studio" aria-label="Materiais de texto Graphy">
    <div className="roforge-panel-heading">Texto e materiais <span>{GRAPHY_BASE_IDS.length} efeitos · {GRAPHY_BASE_IDS.length*6} variações</span></div>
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
    {chosenBase && isText && <div className="graphy-variants">
      <div className="roforge-panel-heading">Variações · {GRAPHY_MATERIALS[chosenBase].label}</div>
      <button type="button" aria-pressed={chosen===chosenBase} onClick={()=>onMaterial(chosenBase)}>Original</button>
      <div className="graphy-material-grid">
        {GRAPHY_VARIANT_SLOTS.map(slot=>{
          const id=graphyVariantId(chosenBase,slot);
          return <button type="button" key={id} aria-pressed={chosen===id} onClick={()=>onMaterial(id)}>
            <GraphyMaterialSwatch id={id} font={currentFont} sample="Aa"/>
            <small>{GRAPHY_MATERIALS[id].label.split(" · ").at(-1)}</small>
          </button>;
        })}
      </div>
    </div>}
    <div className="graphy-material-grid">
      {ids.map(id=><button key={id} type="button" disabled={!isText} aria-label={"Aplicar "+GRAPHY_MATERIALS[id].label}
        aria-pressed={chosenBase===id} onClick={()=>onMaterial(id)}>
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
