"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { GRAPHY_MATERIALS, graphyFontCss, type GraphyMaterialId } from "@/lib/ui/graphy-text-material";
import { downloadGraphyTextPng } from "@/lib/ui/graphy-text-png";
import { renderGraphyRaster } from "@/lib/ui/graphy-text-raster";
import type { FireRaster } from "@/lib/ui/graphy-fire-renderer";
import { GRAPHY_BASE_IDS, GRAPHY_LEGACY_VARIANT_SLOTS, GRAPHY_NEW_VARIANT_SLOTS, graphyHasLegacy, graphyIsLegacySlot, graphySlotsForBase, graphyVariantId, splitGraphyMaterial, type GraphyVariantSlot } from "@/lib/ui/graphy-text-types";
import { GRAPHY_FAMILY_CONTROLS, GRAPHY_PARAM_LABELS, GRAPHY_TYPE_STYLES, type GraphyVariantOptions, type GraphyTypeStyle, type GraphySceneOptions } from "@/lib/ui/graphy-variant-options";
import { graphyFamily, graphyVariantName } from "@/lib/ui/graphy-variant-registry";
import { GraphyMaterialSwatch } from "./graphy-material-text";
import { robloxEnumOptions } from "@/lib/ui/roblox-enums";
import type { UiNode } from "@/lib/ui/schema";

const Graphy3DPreview=dynamic(()=>import("./graphy-3d-preview").then(m=>m.Graphy3DPreview),{ssr:false});
const STYLE_LABELS:Record<GraphyTypeStyle,string>={
  auto:"Automática do efeito",original:"Fonte original",rounded:"Arredondada",serif:"Serifada",mono:"Monoespaçada",display:"Impactante",script:"Manuscrita",slab:"Serifa pesada",
};
const NO_OPTIONS:GraphyVariantOptions={};
const NO_SCENE:GraphySceneOptions={};
type UpdateOptions=(id:GraphyMaterialId,options:GraphyVariantOptions|null)=>void;

/** Preview values update immediately; commit a pointer drag once so expensive
 * material rasterization and undo history do not run for every movement.
 * Keyboard changes commit normally and preserve accessible native controls. */
function RangeField({label,value,onChange,onPreview,min=0,max=100,unit="%"}:{
  label:string;value:number;onChange:(v:number)=>void;onPreview?:(v:number)=>void;min?:number;max?:number;unit?:string;
}){
  const [draft,setDraft]=useState(value);
  const dragging=useRef(false),draftRef=useRef(value);
  useEffect(()=>{draftRef.current=value;setDraft(value);},[value]);
  const update=(n:number)=>{
    draftRef.current=n;setDraft(n);
    if(dragging.current)onPreview?.(n);
    else if(n!==value)onChange(n);
  };
  const end=()=>{
    if(!dragging.current)return;dragging.current=false;
    if(draftRef.current!==value)onChange(draftRef.current);
  };
  return <label className="graphy-range-field">
    <span>{label}<output>{draft}{unit}</output></span>
    <input aria-label={label} type="range" min={min} max={max} step={1} value={draft}
      onPointerDown={e=>{dragging.current=true;e.currentTarget.setPointerCapture?.(e.pointerId);}}
      onPointerUp={end}
      onPointerCancel={()=>{dragging.current=false;draftRef.current=value;setDraft(value);onPreview?.(value);}}
      onBlur={end} onChange={e=>update(Number(e.target.value))}/>
  </label>;
}
function Graphy3DAuthoring({text,font,id,options,onChange}:{text:string;font:string;id:GraphyMaterialId;options:GraphyVariantOptions;onChange:(next:GraphyVariantOptions)=>void}){
  const [source,setSource]=useState<FireRaster|null>(null);
  const [error,setError]=useState<string|null>(null);
  // Only rerasterize the underlying material when its 2D geometry changes.
  // Orbit/camera/lighting changes are handled by the WebGL authoring scene.
  const planarKey=JSON.stringify({...options,renderMode:"2d",scene:undefined});
  useEffect(()=>{
    try{
      const settings=JSON.parse(planarKey) as GraphyVariantOptions;
      const css=graphyFontCss(font),spec=`${css.fontStyle} ${css.fontWeight} 96px ${css.fontFamily}`;
      setSource(renderGraphyRaster(text,spec,id,96,settings));setError(null);
    }catch(e){setSource(null);setError(e instanceof Error?e.message:"Prévia indisponível.");}
  },[text,font,id,planarKey]);
  const scene=options.scene??NO_SCENE;
  const [draftScene,setDraftScene]=useState<GraphySceneOptions|null>(null);
  useEffect(()=>setDraftScene(null),[scene]);
  const previewScene=(part:GraphySceneOptions)=>setDraftScene({...scene,...part});
  const changeScene=(part:GraphySceneOptions)=>{setDraftScene(null);onChange({...options,scene:{...scene,...part}});};
  return <div className="graphy-config-scene">
    {error&&<p role="alert" className="roforge-image-error">{error}</p>}
    {source&&<Graphy3DPreview raster={source} options={draftScene??scene} onOptions={changeScene}/>}
    <div className="graphy-field-grid">
      <RangeField label="Profundidade" value={scene.depth??35} onPreview={depth=>previewScene({depth})} onChange={depth=>changeScene({depth})}/>
      <RangeField label="Chanfro 3D" value={scene.bevel??24} onPreview={bevel=>previewScene({bevel})} onChange={bevel=>changeScene({bevel})}/>
      <RangeField label="Inclinação 3D" min={-85} max={85} unit="°" value={scene.pitch??10} onPreview={pitch=>previewScene({pitch})} onChange={pitch=>changeScene({pitch})}/>
      <RangeField label="Rotação 3D" min={-180} max={180} unit="°" value={scene.yaw??14} onPreview={yaw=>previewScene({yaw})} onChange={yaw=>changeScene({yaw})}/>
      <RangeField label="Intensidade da luz" value={scene.light??62} onPreview={light=>previewScene({light})} onChange={light=>changeScene({light})}/>
      <RangeField label="Direção da luz" max={360} unit="°" value={scene.lightAngle??315} onPreview={lightAngle=>previewScene({lightAngle})} onChange={lightAngle=>changeScene({lightAngle})}/>
      <RangeField label="Rugosidade 3D" value={scene.roughness??40} onPreview={roughness=>previewScene({roughness})} onChange={roughness=>changeScene({roughness})}/>
    </div>
  </div>;
}
function Configurator({id,options,onOptions,font,text}:{
  id:GraphyMaterialId;options:GraphyVariantOptions;onOptions:UpdateOptions;font:string;text:string;
}){
  const {base,slot}=splitGraphyMaterial(id),family=graphyFamily(base);
  const activeForm=options.form??slot,legacyForm=graphyHasLegacy(base)&&activeForm!==undefined&&graphyIsLegacySlot(activeForm);
  const [draftOptions,setDraftOptions]=useState<GraphyVariantOptions|null>(null);
  const pendingPreview=useRef<GraphyVariantOptions|null>(null),previewTimer=useRef<number|null>(null);
  const clearPreview=()=>{
    if(previewTimer.current!==null)window.clearTimeout(previewTimer.current);
    previewTimer.current=null;pendingPreview.current=null;setDraftOptions(null);
  };
  useEffect(()=>{clearPreview();return ()=>{if(previewTimer.current!==null)window.clearTimeout(previewTimer.current);};},[options]);
  const preview=(next:Partial<GraphyVariantOptions>)=>{
    if(options.renderMode==="3d")return;
    pendingPreview.current={...options,...next};
    if(previewTimer.current===null)previewTimer.current=window.setTimeout(()=>{
      previewTimer.current=null;setDraftOptions(pendingPreview.current);
    },70);
  };
  const patch=(next:Partial<GraphyVariantOptions>)=>{clearPreview();onOptions(id,{...options,...next});};
  const gradient:NonNullable<GraphyVariantOptions["gradient"]>=options.gradient??{start:"#ffffff",end:"#e88a32",angle:90,amount:65};
  const orderedStops=[...(gradient.stops??[])].sort((a,b)=>a.at-b.at);
  let previousStop=0;
  const stops=orderedStops.map((stop,i)=>{
    const at=Math.max(previousStop+1,Math.min(100-orderedStops.length+i,Math.round(stop.at)));
    previousStop=at;return {...stop,at};
  });
  const withStop=(index:number,part:Partial<{color:string;at:number}>)=>{
    const low=(stops[index-1]?.at??0)+1,high=(stops[index+1]?.at??100)-1;
    return {...gradient,stops:stops.map((stop,i)=>i===index?{...stop,...part,
      at:part.at===undefined?stop.at:Math.max(low,Math.min(high,part.at))}:stop)};
  };
  const boundaries=[0,...stops.map(s=>s.at),100];
  const gap=boundaries.slice(0,-1).map((at,i)=>({at,end:boundaries[i+1],index:i})).sort((a,b)=>(b.end-b.at)-(a.end-a.at))[0];
  const addStop=()=>{
    if(stops.length>=6||!gap||gap.end-gap.at<2)return;
    const before=stops[gap.index-1]?.color??gradient.start,after=stops[gap.index]?.color??gradient.end;
    const mid="#"+[1,3,5].map(i=>Math.round((parseInt(before.slice(i,i+2),16)+parseInt(after.slice(i,i+2),16))/2).toString(16).padStart(2,"0")).join("");
    const next=[...stops];next.splice(gap.index,0,{color:mid,at:Math.round((gap.at+gap.end)/2)});
    patch({gradient:{...gradient,stops:next}});
  };
  return <section className="graphy-configurator" aria-label="Personalizar material selecionado">
    <div className="graphy-config-heading">
      <div><small>Personalizar material</small><strong>{GRAPHY_MATERIALS[id].label}</strong></div>
      <button type="button" className="graphy-config-reset" disabled={!Object.keys(options).length} onClick={()=>onOptions(id,null)}>Restaurar</button>
    </div>
    <div className="graphy-render-switch" aria-label="Modo de criação">
      <button type="button" aria-pressed={options.renderMode!=="3d"} onClick={()=>patch({renderMode:"2d"})}>2D</button>
      <button type="button" aria-pressed={options.renderMode==="3d"} onClick={()=>patch({renderMode:"3d"})}>3D · Modelar</button>
    </div>
    {!slot&&<p className="roforge-inspector-description">O efeito original é preservado sem ajustes. Para personalizar a construção ou as propriedades, é criado um estudo procedural deste efeito.</p>}
    {legacyForm&&<p className="roforge-inspector-description">Esta é uma variação anterior preservada. Cor, fonte e 3D podem ser ajustados mantendo sua construção. Alterar parâmetros físicos cria um estudo novo equivalente; Restaurar volta à versão anterior intacta.</p>}
    {options.renderMode!=="3d"&&<div className="graphy-config-live"><GraphyMaterialSwatch id={id} font={font} sample={text.split("\n")[0].slice(0,36)||"Aa"} options={draftOptions??options}/></div>}
    {options.renderMode==="3d"&&<Graphy3DAuthoring text={text} font={font} id={id} options={options} onChange={next=>onOptions(id,next)}/>}
    <details open className="graphy-config-group">
      <summary>Forma e tipografia</summary>
      <div className="graphy-field-grid">
        <label className="graphy-font-label">Construção
          <select aria-label="Construção do material" value={options.form??"auto"} onChange={e=>patch({form:e.target.value==="auto"?undefined:Number(e.target.value) as GraphyVariantSlot})}>
            <option value="auto">{slot?"Seguir a variação":"Forma original"}</option>
            {graphyHasLegacy(base)&&<optgroup label="Variações anteriores">{GRAPHY_LEGACY_VARIANT_SLOTS.map(n=><option key={n} value={n}>{graphyVariantName(base,n)}</option>)}</optgroup>}
            <optgroup label="Novas construções">{GRAPHY_NEW_VARIANT_SLOTS.map(n=><option key={n} value={n}>{graphyVariantName(base,n)}</option>)}</optgroup>
          </select>
        </label>
        <label className="graphy-font-label">Estilo de fonte
          <select aria-label="Estilo tipográfico" value={options.typeStyle??"auto"} onChange={e=>patch({typeStyle:e.target.value as GraphyTypeStyle})}>
            {GRAPHY_TYPE_STYLES.map(k=><option key={k} value={k}>{STYLE_LABELS[k]}</option>)}
          </select>
        </label>
        <RangeField label="Largura" value={options.width??50} onPreview={width=>preview({width})} onChange={width=>patch({width})}/>
        <RangeField label="Inclinação" value={options.slant??50} onPreview={slant=>preview({slant})} onChange={slant=>patch({slant})}/>
        <RangeField label="Peso da fonte" value={options.weight??50} onPreview={weight=>preview({weight})} onChange={weight=>patch({weight})}/>
        <RangeField label="Direção" value={options.direction??0} max={360} unit="°" onPreview={direction=>preview({direction})} onChange={direction=>patch({direction})}/>
        <RangeField label="Vento" value={options.wind??0} onPreview={wind=>preview({wind})} onChange={wind=>patch({wind})}/>
        <RangeField label="Distorção" value={options.distortion??0} onPreview={distortion=>preview({distortion})} onChange={distortion=>patch({distortion})}/>
      </div>
    </details>
    <details open className="graphy-config-group">
      <summary>Propriedades do material</summary>
      <div className="graphy-field-grid">
        {GRAPHY_FAMILY_CONTROLS[family].map(key=><RangeField key={key} label={GRAPHY_PARAM_LABELS[key]}
          value={options.params?.[key]??50} onPreview={v=>preview({params:{...options.params,[key]:v}})} onChange={v=>patch({params:{...options.params,[key]:v}})}/>)}
      </div>
    </details>
    <details className="graphy-config-group">
      <summary>Cores e degradê</summary>
      <div className="graphy-config-colors">
        <label><input type="checkbox" checked={Boolean(options.tint)} onChange={e=>patch({tint:e.target.checked?"#e88a32":undefined})}/> Personalizar cor</label>
        {options.tint&&<><label className="graphy-color-field">Cor do material <input type="color" aria-label="Cor do material" value={options.tint} onChange={e=>patch({tint:e.target.value})}/></label>
          <RangeField label="Intensidade da cor" value={options.tintAmount??65} onPreview={tintAmount=>preview({tintAmount})} onChange={tintAmount=>patch({tintAmount})}/></>}
        <label><input type="checkbox" checked={Boolean(options.gradient)} onChange={e=>patch({gradient:e.target.checked?gradient:undefined})}/> Aplicar degradê</label>
        {options.gradient&&<>
          <label className="graphy-font-label">Tipo de degradê
            <select aria-label="Tipo de degradê" value={gradient.mode??"linear"} onChange={e=>patch({gradient:{...gradient,mode:e.target.value as "linear"|"radial"|"conic"}})}>
              <option value="linear">Linear</option><option value="radial">Radial</option><option value="conic">Cônico</option>
            </select>
          </label>
          <div className="graphy-color-pair">
            <label>Início <input type="color" aria-label="Cor inicial do degradê" value={gradient.start} onChange={e=>patch({gradient:{...gradient,start:e.target.value}})}/></label>
            <label>Fim <input type="color" aria-label="Cor final do degradê" value={gradient.end} onChange={e=>patch({gradient:{...gradient,end:e.target.value}})}/></label>
          </div>
          <div className="graphy-gradient-stops">
            {stops.map((stop,i)=><div className="graphy-gradient-stop" key={i}>
              <input type="color" aria-label={`Cor intermediária ${i+1}`} value={stop.color} onChange={e=>patch({gradient:withStop(i,{color:e.target.value})})}/>
              <RangeField label={`Posição ${i+1}`} min={(stops[i-1]?.at??0)+1} max={(stops[i+1]?.at??100)-1} value={stop.at}
                onPreview={at=>preview({gradient:withStop(i,{at})})} onChange={at=>patch({gradient:withStop(i,{at})})}/>
              <button type="button" aria-label={`Remover cor intermediária ${i+1}`} onClick={()=>patch({gradient:{...gradient,stops:stops.filter((_,n)=>n!==i)}})}>×</button>
            </div>)}
            <button type="button" className="graphy-config-reset" disabled={stops.length>=6||gap.end-gap.at<2} onClick={addStop}>+ Cor intermediária ({stops.length+2}/8)</button>
          </div>
          {gradient.mode!=="radial"&&<RangeField label="Ângulo do degradê" max={360} unit="°" value={gradient.angle} onPreview={angle=>preview({gradient:{...gradient,angle}})} onChange={angle=>patch({gradient:{...gradient,angle}})}/>}
          {(gradient.mode==="radial"||gradient.mode==="conic")&&<>
            <RangeField label="Centro horizontal" value={gradient.centerX??50} onPreview={centerX=>preview({gradient:{...gradient,centerX}})} onChange={centerX=>patch({gradient:{...gradient,centerX}})}/>
            <RangeField label="Centro vertical" value={gradient.centerY??50} onPreview={centerY=>preview({gradient:{...gradient,centerY}})} onChange={centerY=>patch({gradient:{...gradient,centerY}})}/>
          </>}
          <RangeField label="Intensidade do degradê" value={gradient.amount} onPreview={amount=>preview({gradient:{...gradient,amount}})} onChange={amount=>patch({gradient:{...gradient,amount}})}/></>}
      </div>
    </details>
  </section>;
}

export function GraphyTextStudio({selected,onMaterial,onFont,onOptions}:{selected:UiNode|undefined;onMaterial:(id:GraphyMaterialId|null)=>void;onFont:(font:string)=>void;onOptions:UpdateOptions}) {
  const [category,setCategory]=useState("Todos");
  const [query,setQuery]=useState("");
  const isText=Boolean(selected && ["TextLabel","TextButton","TextBox"].includes(selected.className));
  const font=selected?.properties.Font;
  const currentFont=font && typeof font==="object" && font.type==="EnumItem" ? font.value : "Legacy";
  const fonts=robloxEnumOptions("Font").filter(name=>name!=="Unknown");
  const graphy=selected?.editorData?.graphyText,chosen=graphy?.material;
  const chosenBase=chosen?splitGraphyMaterial(chosen).base:undefined;
  const activeOptions=chosen?graphy?.variantOptions?.[chosen]:undefined;
  const value=selected?.properties.Text;
  const text=typeof value==="string"?value:selected?.name??"Texto";
  const normalize=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
  const term=normalize(query);
  const ids=GRAPHY_BASE_IDS.filter(id=>(category==="Todos" || GRAPHY_MATERIALS[id].category===category) &&
    [id,...graphySlotsForBase(id).map(slot=>graphyVariantId(id,slot))]
      .some(material=>normalize(GRAPHY_MATERIALS[material].label).includes(term)));
  return <section className="graphy-text-studio" aria-label="Materiais de texto Graphy">
    <div className="roforge-panel-heading">Texto e materiais <span>{GRAPHY_BASE_IDS.length} efeitos · {GRAPHY_BASE_IDS.reduce((total,b)=>total+graphySlotsForBase(b).length,0)} variações</span></div>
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
      <div className="graphy-variant-group" aria-label="Novas construções">
        <div className="roforge-panel-heading">Novas construções <span>6</span></div>
        <div className="graphy-material-grid">
          {GRAPHY_NEW_VARIANT_SLOTS.map(slot=>{
            const id=graphyVariantId(chosenBase,slot);
            return <button type="button" key={id} aria-pressed={chosen===id} onClick={()=>onMaterial(id)}>
              <GraphyMaterialSwatch id={id} font={currentFont} sample="Aa" options={graphy?.variantOptions?.[id]}/>
              <small>{graphyVariantName(chosenBase,slot)}</small>
            </button>;
          })}
        </div>
      </div>
      {graphyHasLegacy(chosenBase)&&<div className="graphy-variant-group" aria-label="Variações anteriores preservadas">
        <div className="roforge-panel-heading">Anteriores preservadas <span>6</span></div>
        <div className="graphy-material-grid">
          {GRAPHY_LEGACY_VARIANT_SLOTS.map(slot=>{
            const id=graphyVariantId(chosenBase,slot);
            return <button type="button" key={id} aria-pressed={chosen===id} onClick={()=>onMaterial(id)}>
              <GraphyMaterialSwatch id={id} font={currentFont} sample="Aa" options={graphy?.variantOptions?.[id]}/>
              <small>{graphyVariantName(chosenBase,slot)}</small>
            </button>;
          })}
        </div>
      </div>}
    </div>}
    {chosen&&isText&&<Configurator key={chosen} id={chosen} options={activeOptions??NO_OPTIONS} onOptions={onOptions} font={currentFont} text={text}/>}
    {chosen&&isText&&<div className="graphy-config-actions">
      <button type="button" className="roforge-image-import" onClick={()=>downloadGraphyTextPng(text,currentFont,chosen,activeOptions)}>Baixar textura PNG</button>
      <button type="button" className="roforge-image-import" onClick={()=>onMaterial(null)}>Remover material</button>
    </div>}
    <div className="graphy-material-grid">
      {ids.map(id=><button key={id} type="button" disabled={!isText} aria-label={"Aplicar "+GRAPHY_MATERIALS[id].label}
        aria-pressed={chosenBase===id} onClick={()=>onMaterial(id)}>
        <GraphyMaterialSwatch id={id} font={currentFont} options={graphy?.variantOptions?.[id]}/>
        <small>{GRAPHY_MATERIALS[id].category}</small>
      </button>)}
    </div>
    {!ids.length && <p className="roforge-inspector-description">Nenhum material encontrado.</p>}
    <p className="roforge-inspector-description">A prévia e o PNG usam a mesma textura transparente. No Roblox, o texto nativo mantém gradiente e contorno simplificados; para reproduzir o material, importe o PNG como imagem.</p>
  </section>;
}
