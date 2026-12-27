"use client";
import {FloatingField} from "@/components/ui/floating-field";

import { useEffect, useRef, useState } from "react";
import { Download, ImagePlus, Layers3, RotateCcw, SlidersHorizontal, Settings2 } from "lucide-react";
import { DEFAULT_TEXTURE, TEXTURE_KINDS, TEXTURE_LABELS, TextureConfigSchema, textureSteps, texturePreset,
  type TextureConfig, type TextureMaps } from "@/lib/ui/texture";

type MapKind = "color" | "height" | "normal" | "roughness";
const mapLabels:Record<MapKind,string>={color:"Cor",height:"Altura",normal:"Normal",roughness:"Rugosidade"};
function mapCanvas(maps:TextureMaps,kind:MapKind) {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=maps.size;
  const ctx=canvas.getContext("2d");
  if(!ctx)throw new Error("Canvas indisponível.");
  const pixels=ctx.createImageData(maps.size,maps.size);
  pixels.data.set(maps[kind]);ctx.putImageData(pixels,0,0);
  return canvas;
}
function download(blob:Blob,name:string) {
  const url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function TextureStudio({onImport,active}:{onImport:(dataUrl:string)=>void;active:boolean}) {
  const [config,setConfig]=useState<TextureConfig>(DEFAULT_TEXTURE);
  const [source,setSource]=useState<ImageBitmap|null>(null);
  const [sourceName,setSourceName]=useState("");
  const [maps,setMaps]=useState<TextureMaps|null>(null);
  const [mapKind,setMapKind]=useState<MapKind>("color");
  const [repeat,setRepeat]=useState(2);
  const [panels,setPanels]=useState({tools:false,inspector:false});
  const [status,setStatus]=useState("");
  const [error,setError]=useState("");
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const fileRef=useRef<HTMLInputElement>(null);
  const presetRef=useRef<HTMLInputElement>(null);
  const loadId=useRef(0);
  const rendered=useRef<{config:TextureConfig;source:ImageBitmap|null}|null>(null);
  const patch=(values:Partial<TextureConfig>)=>{setConfig(c=>({...c,...values}));setStatus("");setError("");};
  useEffect(()=>{if(window.matchMedia("(min-width: 1200px)").matches)setPanels({tools:true,inspector:true});},[]);
  useEffect(()=>()=>source?.close(),[source]);
  useEffect(()=>{
    if(!active)return;
    let cancelled=false;
    let timer:ReturnType<typeof setTimeout>;
    const generate=()=>{
      try {
        let pixels:ImageData|undefined;
        if(config.source==="image") {
          if(!source){rendered.current=null;setMaps(null);setError("Importe uma imagem para esta configuração.");return;}
          const canvas=document.createElement("canvas");canvas.width=config.size;canvas.height=config.size;
          const ctx=canvas.getContext("2d",{willReadFrequently:true});
          if(!ctx)throw new Error("Canvas indisponível.");
          ctx.drawImage(source,0,0,canvas.width,canvas.height);pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
        }
        const steps=textureSteps(config,pixels);
        const advance=()=>{
          if(cancelled)return;
          try {
            const start=performance.now();
            let next=steps.next();
            while(!next.done && performance.now()-start<12)next=steps.next();
            if(next.done){setMaps(next.value);rendered.current={config,source};}
            else timer=setTimeout(advance,0);
          } catch {setError("Não foi possível gerar a textura.");setMaps(null);}
        };
        advance();
      } catch {setError("Não foi possível gerar a textura.");setMaps(null);}
    };
    timer=setTimeout(generate,120);
    return ()=>{cancelled=true;clearTimeout(timer);};
  },[config,source,active]);
  useEffect(()=>{
    const canvas=canvasRef.current;
    if(!canvas||!maps)return;
    const tile=mapCanvas(maps,mapKind);
    const side=768;canvas.width=canvas.height=side;
    const ctx=canvas.getContext("2d");if(!ctx)return;
    const step=side/repeat;
    for(let y=0;y<repeat;y++)for(let x=0;x<repeat;x++)ctx.drawImage(tile,x*step,y*step,step,step);
  },[maps,mapKind,repeat]);
  const loadImage=async(file:File)=>{
    const id=++loadId.current;
    if(!file.size||file.size>12*1024*1024){setError("Escolha uma imagem de até 12 MB.");return;}
    try {
      const bytes=new Uint8Array(await file.slice(0,16).arrayBuffer());
      const png=[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v);
      const jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
      const webp=String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP";
      if(!png&&!jpeg&&!webp)throw new Error();
      const bitmap=await createImageBitmap(file);
      if(id!==loadId.current||!bitmap.width||!bitmap.height||bitmap.width>4096||bitmap.height>4096){bitmap.close();throw new Error();}
      setSource(bitmap);setSourceName(file.name);patch({source:"image"});
    } catch {setError("Imagem inválida. Use PNG, JPEG ou WebP de até 4096 px por lado.");}
  };
  const exportMap=(send=false)=>{
    if(!maps||rendered.current?.config!==config||rendered.current.source!==source){setError("Aguarde a atualização da textura.");return;}
    const canvas=mapCanvas(maps,mapKind);
    if(send){try{onImport(canvas.toDataURL("image/png"));}catch{setError("Não foi possível enviar ao editor.");}return;}
    canvas.toBlob(blob=>{if(blob){download(blob,"texture-"+config.kind+"-"+mapKind+".png");setStatus("Mapa preparado");}else setError("Falha ao exportar.");},"image/png");
  };
  const openPreset=async(file:File)=>{
    try {
      if(file.size>20000)throw new Error();
      const parsed=TextureConfigSchema.parse(JSON.parse(await file.text()));
      setConfig(parsed);setError("");setStatus("Configuração aberta");
    } catch {setError("Configuração inválida.");}
  };
  const toggle=(panel:"tools"|"inspector")=>setPanels(p=>({
    tools:panel==="tools"?!p.tools:window.matchMedia("(max-width: 1199px)").matches?false:p.tools,
    inspector:panel==="inspector"?!p.inspector:window.matchMedia("(max-width: 1199px)").matches?false:p.inspector
  }));
  const range=(key:"scale"|"variation"|"relief"|"roughness",label:string,min:number,max:number,step:number)=>
    <label className="ht-range" key={key}><span>{label}<output>{config[key]}</output></span>
      <input type="range" min={min} max={max} step={step} value={config[key]} onChange={e=>patch({[key]:Number(e.target.value)})}/></label>;
  return <main className="roforge-editor halftone-studio texture-studio" data-tools-open={panels.tools} data-inspector-open={panels.inspector}>
    <header className="roforge-topbar ht-topbar">
      <div className="ht-title"><Layers3 size={18}/><strong>Texture</strong></div>
      <div className="ht-topbar-actions" role="group" aria-label="Ações do gerador">
        <button className="ht-reset" onClick={()=>{setConfig(DEFAULT_TEXTURE);setMapKind("color");setRepeat(2);setError("");setStatus("Configuração restaurada");}}><RotateCcw size={14}/> Restaurar</button>
      <button className="ht-reset" aria-label="Salvar configuração" onClick={()=>download(new Blob([JSON.stringify(config,null,2)],{type:"application/json"}),"texture.json")}><span>Salvar<span className="ht-action-detail"> configuração</span></span></button>
      <input hidden ref={presetRef} type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];if(f)void openPreset(f);e.target.value="";}}/>
      <button className="ht-reset" aria-label="Abrir configuração" onClick={()=>presetRef.current?.click()}><span>Abrir<span className="ht-action-detail"> configuração</span></span></button>
      </div>
    </header>
    <div className="roforge-workspace">
      <div className="studio-panel-rail studio-panel-rail-left"><button aria-expanded={panels.tools} aria-controls="texture-tools" onClick={()=>toggle("tools")}><SlidersHorizontal size={16}/> Ferramentas</button></div>
      <div className="studio-panel-rail studio-panel-rail-right"><button aria-expanded={panels.inspector} aria-controls="texture-inspector" onClick={()=>toggle("inspector")}><Settings2 size={16}/> Propriedades</button></div>
      <aside id="texture-tools" className="roforge-left-panel studio-floating-panel studio-tools ht-controls" hidden={!panels.tools}>
        <div className="roforge-panel-heading">Materiais</div>
        <section><h2>Origem</h2><div className="ht-options">
          <button aria-pressed={config.source==="procedural"} onClick={()=>patch({source:"procedural"})}>Procedural</button>
          <button aria-pressed={config.source==="image"} onClick={()=>{if(source)patch({source:"image"});else fileRef.current?.click();}}>Imagem</button>
        </div>
          <input hidden ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0];if(f)void loadImage(f);e.target.value="";}}/>
          <button className="ht-upload" onClick={()=>fileRef.current?.click()}><ImagePlus size={15}/> {sourceName||"Importar imagem"}</button>
          {config.source==="image"&&<label className="ht-check"><input type="checkbox" checked={config.mirror} onChange={e=>patch({mirror:e.target.checked})}/> Espelhar para repetir</label>}
        </section>
        {config.source==="procedural"&&<section><h2>Materiais</h2><div className="ht-shapes">{TEXTURE_KINDS.map(kind=>
          <button key={kind} aria-pressed={config.kind===kind} onClick={()=>patch(texturePreset(kind) as Partial<TextureConfig>)}>{TEXTURE_LABELS[kind]}</button>)}</div>
          <FloatingField label="Variação da semente" type="number" min={0} max={2147483647} value={config.seed} onChange={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=0&&n<=2147483647)patch({seed:n});}}/>
          <button className="ht-upload" onClick={()=>patch({seed:(config.seed+1)%2147483648})}>Variar padrão</button>
          {range("scale","Escala do padrão",2,24,1)}
          {range("variation","Variação de cor",0,1,.05)}
        </section>}
      </aside>
      <aside id="texture-inspector" className="roforge-right-panel studio-floating-panel studio-inspector ht-controls" hidden={!panels.inspector}>
        <div className="roforge-inspector-header"><Settings2 size={15}/><strong>Propriedades</strong><span>Texture</span></div>
        <section><h2>Material</h2>
          <label>Cor base<input type="color" value={config.color} disabled={config.source==="image"} onChange={e=>patch({color:e.target.value})}/></label>
          {range("relief","Intensidade do relevo",0,2,.05)}
          {range("roughness","Rugosidade",0,1,.05)}
          <label>Resolução<select value={config.size} onChange={e=>patch({size:Number(e.target.value)})}>
            {[128,256,512,1024].map(n=><option key={n} value={n}>{n} × {n}</option>)}
          </select></label>
        </section>
      </aside>
      <section className="ht-preview roforge-canvas-area" aria-label="Prévia da textura">
        <div className="ht-preview-bar"><strong>{mapLabels[mapKind]} · {config.size} × {config.size}</strong></div>
        <div className="ht-canvas-wrap"><canvas ref={canvasRef} aria-label="Textura repetida" style={{visibility:maps?"visible":"hidden"}}/></div>
        <footer className="ht-output texture-output"><div className="ht-output-controls">
          <div className="ht-actions" role="group" aria-label="Mapa da textura">{(Object.keys(mapLabels) as MapKind[]).map(kind=>
            <button key={kind} aria-pressed={mapKind===kind} onClick={()=>setMapKind(kind)}>{mapLabels[kind]}</button>)}</div>
          <label>Repetição <select value={repeat} onChange={e=>setRepeat(Number(e.target.value))}>{[1,2,3,4].map(n=><option key={n} value={n}>{n} × {n}</option>)}</select></label>
          <button className="ht-reset" disabled={!maps} onClick={()=>exportMap()}><Download size={14}/> PNG</button>
          <button className="ht-reset" disabled={!maps} onClick={()=>exportMap(true)}>Usar no editor</button>
          <div className="ht-status" role="status">{error||status||"Prévia de repetição do mapa selecionado."}</div>
        </div></footer>
      </section>
    </div>
  </main>;
}
