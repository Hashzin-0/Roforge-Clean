"use client";
import {FloatingField} from "@/components/ui/floating-field";
import { useEffect, useRef, useState } from "react";
import { Download, ImagePlus, RotateCcw, Sparkles, SlidersHorizontal, Settings2 } from "lucide-react";
import { DEFAULT_HALFTONE, HALFTONE_SHAPES, HALFTONE_PATHS, HalftoneConfigSchema, drawHalftone, generateHalftone, halftoneSvg, halftonePdf, sourceStrength,
  type HalftoneConfig, type HalftoneMark } from "@/lib/ui/halftone";

const shapeLabels={circle:"Círculo",square:"Quadrado",diamond:"Losango",triangle:"Triângulo",line:"Linha",cross:"Cruz",star:"Estrela",arrow:"Seta",hexagon:"Hexágono",glyph:"Símbolo"};
const sources=[["radial","Radial"],["linear","Linear"],["diamond","Losango"],["text","Texto"],["image","Imagem"]] as const;
const presets=[
  {label:"Pontos radiais",values:{source:"radial",shape:"circle",layout:"staggered"}},
  {label:"Quadrados",values:{source:"linear",shape:"square",layout:"grid"}},
  {label:"Diamante",values:{source:"radial",shape:"diamond",layout:"staggered",shapeRotation:0}},
  {label:"Setas",values:{source:"diamond",shape:"arrow",layout:"hex",rotation:-15,shapeRotation:-35}},
  {label:"Linhas",values:{source:"linear",shape:"line",layout:"grid",rotation:35}}
] satisfies Array<{label:string;values:Partial<HalftoneConfig>}>;

function saveBlob(blob:Blob,name:string) {
  const url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function sourceCanvas(config:HalftoneConfig,image:HTMLImageElement|null) {
  const canvas=document.createElement("canvas");canvas.width=config.width;canvas.height=config.height;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx)throw new Error("Canvas indisponível.");
  ctx.fillStyle="#000";ctx.fillRect(0,0,canvas.width,canvas.height);
  if(["radial","linear","diamond"].includes(config.source)) {
    const pixels=ctx.createImageData(canvas.width,canvas.height);
    for(let y=0;y<canvas.height;y++) for(let x=0;x<canvas.width;x++) {
      const i=(y*canvas.width+x)*4;
      const v=Math.round(255*sourceStrength(config.source,x/canvas.width,y/canvas.height,config.centerX,config.centerY,config.spread,config.sourceAngle));
      pixels.data[i]=v;pixels.data[i+1]=v;pixels.data[i+2]=v;pixels.data[i+3]=255;
    }
    return pixels;
  }
  if(config.source==="text"){
    ctx.fillStyle="#fff";ctx.textAlign="center";ctx.textBaseline="middle";
    let size=Math.min(canvas.height*.55,canvas.width*.35);
    ctx.font="bold "+size+"px "+config.font;
    const measured=ctx.measureText(config.text).width;
    if(measured>canvas.width*.9)size*=canvas.width*.9/measured;
    ctx.font="bold "+size+"px "+config.font;
    ctx.fillText(config.text,canvas.width/2,canvas.height/2);
  } else if(config.source==="image" && image) {
    const scale=Math.min(canvas.width/image.naturalWidth,canvas.height/image.naturalHeight);
    const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
    ctx.drawImage(image,(canvas.width-w)/2,(canvas.height-h)/2,w,h);
  }
  return ctx.getImageData(0,0,canvas.width,canvas.height);
}

export function HalftoneStudio({onImport,active}:{onImport:()=>void;active:boolean}) {
  const [config,setConfig]=useState<HalftoneConfig>(DEFAULT_HALFTONE);
  const [image,setImage]=useState<HTMLImageElement|null>(null);
  const [fileName,setFileName]=useState("");
  const [error,setError]=useState("");
  const [status,setStatus]=useState("");
  const [count,setCount]=useState(0);
  const [showSource,setShowSource]=useState(false);
  const [panels,setPanels]=useState({tools:false,inspector:false});
  useEffect(()=>{
    if(window.matchMedia("(min-width: 1200px)").matches) setPanels({tools:true,inspector:true});
  },[]);
  const togglePanel=(panel:"tools"|"inspector")=>setPanels(current=>({
    tools:panel==="tools"?!current.tools:window.matchMedia("(max-width: 1199px)").matches?false:current.tools,
    inspector:panel==="inspector"?!current.inspector:window.matchMedia("(max-width: 1199px)").matches?false:current.inspector
  }));
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const sourceRef=useRef<HTMLCanvasElement>(null);
  const marksRef=useRef<HalftoneMark[]>([]);
  const renderedConfig=useRef<HalftoneConfig|null>(null);
  const fileRef=useRef<HTMLInputElement>(null);
  const imageUrl=useRef<string|null>(null);
  const loadSequence=useRef(0);
  const presetRef=useRef<HTMLInputElement>(null);
  const patch=(values:Partial<HalftoneConfig>)=>{setConfig(current=>({...current,...values}));setStatus("");};
  useEffect(()=>()=>{if(imageUrl.current)URL.revokeObjectURL(imageUrl.current);},[]);
  useEffect(()=>{
    if(!active)return;
    const timer=setTimeout(()=>{
      try {
        const canvas=canvasRef.current,ctx=canvas?.getContext("2d");
        if(!canvas||!ctx)return;
        canvas.width=config.width;canvas.height=config.height;
        const pixels=config.source==="text"||config.source==="image"?sourceCanvas(config,image):undefined;
        if(showSource && sourceRef.current) {
          const previewConfig={...config,width:Math.max(128,Math.round(config.width*Math.min(1,512/Math.max(config.width,config.height)))),
            height:Math.max(128,Math.round(config.height*Math.min(1,512/Math.max(config.width,config.height))))};
          const source=sourceRef.current;
          source.width=previewConfig.width;source.height=previewConfig.height;
          source.getContext("2d")?.putImageData(sourceCanvas(previewConfig,image),0,0);
        }
        const marks=generateHalftone(config,pixels);
        drawHalftone(ctx,config,marks);marksRef.current=marks;renderedConfig.current=config;
        setCount(marks.length);
      } catch(e){setError(e instanceof Error?e.message:"Falha ao renderizar.");}
    },100);
    return ()=>clearTimeout(timer);
  },[config,image,showSource,active]);
  const loadImage=(file:File)=>{
    if(!["image/png","image/jpeg","image/webp","image/gif","image/avif","image/svg+xml","image/bmp"].includes(file.type) || file.size>12*1024*1024) {
      setError("Escolha uma imagem PNG, JPEG, WebP, GIF, AVIF, BMP ou SVG de até 12 MB.");return;
    }
    const sequence=++loadSequence.current;
    const url=URL.createObjectURL(file),next=new Image();
    next.onload=()=>{
      if(sequence!==loadSequence.current){URL.revokeObjectURL(url);return;}
      if(imageUrl.current)URL.revokeObjectURL(imageUrl.current);
      imageUrl.current=url;setImage(next);setFileName(file.name);setError("");patch({source:"image"});
    };
    next.onerror=()=>{URL.revokeObjectURL(url);setError("Não foi possível ler a imagem.");};
    next.src=url;
  };
  const exportFile=(format:"png"|"webp"|"svg"|"jpeg"|"pdf")=>{
    const canvas=canvasRef.current;
    if(config.source==="image"&&!image){setError("Abra uma imagem primeiro.");return;}
    if(!canvas||renderedConfig.current!==config){setError("Aguarde a atualização da prévia.");return;}
    setError("");
    if(format==="svg"){saveBlob(new Blob([halftoneSvg(config,marksRef.current)],{type:"image/svg+xml"}),"halftone.svg");setStatus("SVG preparado");return;}
    let output=canvas;
    if(format==="jpeg"||format==="pdf") {
      output=document.createElement("canvas");output.width=canvas.width;output.height=canvas.height;
      const ctx=output.getContext("2d");if(!ctx){setError("Canvas indisponível.");return;}
      ctx.fillStyle=config.background;ctx.fillRect(0,0,output.width,output.height);ctx.drawImage(canvas,0,0);
    }
    output.toBlob(async blob=>{
      if(!blob || blob.type!=="image/"+(format==="pdf"?"jpeg":format)){setError("Formato indisponível neste navegador.");return;}
      if(format==="pdf")saveBlob(halftonePdf(new Uint8Array(await blob.arrayBuffer()),output.width,output.height),"halftone.pdf");
      else saveBlob(blob,"halftone."+format);
      setStatus(format.toUpperCase()+" preparado");
    },"image/"+(format==="pdf"?"jpeg":format),.95);
  };
  const sendToEditor=()=>{
    if(config.source==="image"&&!image){setError("Abra uma imagem primeiro.");return;}
    if(renderedConfig.current!==config||!canvasRef.current)return;
    try {
      const source=canvasRef.current,small=document.createElement("canvas");
      const ratio=Math.min(1,1024/Math.max(source.width,source.height));
      small.width=Math.round(source.width*ratio);small.height=Math.round(source.height*ratio);
      const ctx=small.getContext("2d");if(!ctx)throw new Error();
      ctx.drawImage(source,0,0);
      sessionStorage.setItem("roforge-halftone-import",small.toDataURL("image/png"));
      onImport();
    }catch{setError("Não foi possível enviar. Baixe o PNG e importe no editor.");}
  };
  const importPreset=async(file:File)=>{
    try {
      if(file.size>20000)throw new Error();
      const parsed=HalftoneConfigSchema.parse(JSON.parse(await file.text()));
      setConfig(parsed);setError("");setStatus("Predefinição carregada");
    }catch{setError("Arquivo JSON de predefinição inválido.");}
  };
  const numberControl=(key:"spacing"|"rotation"|"shapeRotation"|"density"|"contrast"|"threshold"|"centerX"|"centerY"|"spread"|"sourceAngle",label:string,min:number,max:number,step:number)=>
    <label className="ht-range" key={key}><span>{label}<output>{config[key]}</output></span>
      <input type="range" min={min} max={max} step={step} value={config[key]} onChange={e=>patch({[key]:Number(e.target.value)})}/></label>;
  return <main className="roforge-editor halftone-studio" data-tools-open={panels.tools} data-inspector-open={panels.inspector}>
    <header className="roforge-topbar ht-topbar">
      <div className="ht-title"><Sparkles size={19}/><strong>Halftone</strong></div>
      <span className="ht-topbar-detail">Gerador de retículas</span>
      <div className="ht-topbar-actions" role="group" aria-label="Ações do gerador">
        <button type="button" className="ht-reset" onClick={()=>{setConfig(DEFAULT_HALFTONE);setError("");setStatus("Configuração restaurada");}}><RotateCcw size={15}/> Restaurar</button>
      <label className="ht-check"><input type="checkbox" checked={showSource} onChange={e=>setShowSource(e.target.checked)}/> Mostrar origem</label>
      </div>
    </header>
    <div className="roforge-workspace">
      <div className="studio-panel-rail studio-panel-rail-left">
        <button type="button" aria-controls="ht-tools-panel" aria-expanded={panels.tools} onClick={()=>togglePanel("tools")}><SlidersHorizontal size={16}/> Ferramentas</button>
      </div>
      <div className="studio-panel-rail studio-panel-rail-right">
        <button type="button" aria-controls="ht-inspector-panel" aria-expanded={panels.inspector} onClick={()=>togglePanel("inspector")}><Settings2 size={16}/> Propriedades</button>
      </div>
      <aside id="ht-tools-panel" className="roforge-left-panel studio-floating-panel studio-tools ht-controls" hidden={!panels.tools}>
        <div className="roforge-panel-heading">Ferramentas Halftone</div>
        <section><h2>Predefinições</h2><div className="ht-presets">{presets.map(p=><button key={p.label} onClick={()=>patch({...DEFAULT_HALFTONE,...p.values})}>{p.label}</button>)}</div></section>
        <section><h2>Origem</h2>
          <div className="ht-options">{sources.map(([id,label])=><button key={id} aria-pressed={config.source===id} onClick={()=>patch({source:id})}>{label}</button>)}</div>
          {["radial","linear","diamond"].includes(config.source) && <>
            {numberControl("centerX","Centro horizontal",0,1,.01)}
            {numberControl("centerY","Centro vertical",0,1,.01)}
            {numberControl("spread","Abertura",.1,2,.05)}
            {config.source==="linear"&&numberControl("sourceAngle","Direção do gradiente",-180,180,1)}
          </>}
          {config.source==="text" && <><FloatingField label="Texto" value={config.text} maxLength={120} onChange={e=>patch({text:e.target.value})}/>
            <label>Fonte<select value={config.font} onChange={e=>patch({font:e.target.value as HalftoneConfig["font"]})}>
              {["sans-serif","serif","monospace","cursive"].map(f=><option key={f}>{f}</option>)}</select></label></>}
          {config.source==="image" && <><input ref={fileRef} type="file" hidden accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp,image/svg+xml" onChange={e=>{const f=e.target.files?.[0];if(f)loadImage(f);e.target.value="";}}/>
            <button className="ht-upload" onClick={()=>fileRef.current?.click()}><ImagePlus size={16}/> {fileName||"Abrir imagem"}</button></>}
        </section>
        <section><h2>Forma dos pontos</h2><div className="ht-shapes">{HALFTONE_SHAPES.map(shape=>
          <button key={shape} aria-pressed={config.shape===shape} onClick={()=>patch({shape})}>
            <svg aria-hidden="true" viewBox="-1.5 -1.5 3 3" width="17" height="17">
              {shape==="glyph"?<text x="0" y="0" textAnchor="middle" dominantBaseline="central" fontSize="2" fill="currentColor">{config.glyph}</text>:
                <path d={HALFTONE_PATHS[shape]} fill="currentColor"/>}
            </svg>{shapeLabels[shape]}</button>)}</div>
          {config.shape==="glyph"&&<FloatingField label="Símbolo" value={config.glyph} maxLength={4} onChange={e=>patch({glyph:e.target.value||"✦"})}/>}
          <label>Distribuição<select value={config.layout} onChange={e=>patch({layout:e.target.value as HalftoneConfig["layout"]})}>
            <option value="grid">Grade</option><option value="staggered">Alternada</option><option value="hex">Hexagonal</option></select></label>
          <label>Variação<select value={config.variation} onChange={e=>patch({variation:e.target.value as HalftoneConfig["variation"]})}>
            <option value="size">Tamanho</option><option value="opacity">Opacidade</option><option value="both">Ambos</option></select></label>
          {numberControl("spacing","Espaçamento",4,120,1)}
          {numberControl("rotation","Ângulo da grade", -180,180,1)}
          {numberControl("shapeRotation","Rotação da forma",-180,180,1)}
          {numberControl("density","Densidade",.1,2,.05)}
          {numberControl("contrast","Contraste",.25,3,.05)}
          {numberControl("threshold","Limiar",0,1,.01)}
          <label className="ht-check"><input type="checkbox" checked={config.invert} onChange={e=>patch({invert:e.target.checked})}/> Inverter luminosidade</label>
        </section>
      </aside>
      <aside id="ht-inspector-panel" className="roforge-right-panel studio-floating-panel studio-inspector ht-controls" hidden={!panels.inspector}>
        <div className="roforge-inspector-header"><Settings2 size={15}/> <strong>Propriedades</strong><span>Halftone</span></div>
        <section><h2>Cor e saída</h2>
          <label>Cor da forma<input type="color" value={config.color} onChange={e=>patch({color:e.target.value})}/></label>
          <label>Fundo<input type="color" value={config.background} onChange={e=>patch({background:e.target.value})}/></label>
          <label className="ht-check"><input type="checkbox" checked={config.transparent} onChange={e=>patch({transparent:e.target.checked})}/> Fundo transparente</label>
          <label className="ht-check"><input type="checkbox" disabled={config.source!=="image"} checked={config.sourceColor} onChange={e=>patch({sourceColor:e.target.checked})}/> Cores da imagem</label>
          {(["width","height"] as const).map(key=><label key={key}>{key==="width"?"Largura":"Altura"} (px)
            <input type="number" min={128} max={2048} value={config[key]} onChange={e=>{const n=Number(e.target.value);if(n>=128&&n<=2048)patch({[key]:Math.round(n)});}}/></label>)}
        </section>
      </aside>
      <section className="ht-preview roforge-canvas-area" aria-label="Prévia Halftone">
        <div className="ht-preview-bar"><strong>{showSource?"Origem":"Prévia Halftone"}</strong></div>
        <div className="ht-canvas-wrap">
          <canvas ref={canvasRef} aria-label="Resultado Halftone" style={{display:showSource?"none":undefined}}/>
          {showSource && <canvas ref={sourceRef} aria-label="Origem do Halftone" style={{aspectRatio:config.width+"/"+config.height}}/>}
        </div>
        <footer className="ht-output"><div className="ht-output-controls"><span>{config.width} × {config.height} · {count.toLocaleString("pt-BR")} formas</span>
          <div className="ht-actions">{(["png","webp","jpeg","svg","pdf"] as const).map(format=><button key={format} onClick={()=>exportFile(format)}><Download size={14}/>{format.toUpperCase()}</button>)}
            <button onClick={sendToEditor}>Usar no editor</button></div>
          <div className="ht-actions ht-output-presets"><button onClick={()=>saveBlob(new Blob([JSON.stringify(config,null,2)],{type:"application/json"}),"halftone.json")}>Salvar configuração</button>
            <input ref={presetRef} hidden type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];if(f)void importPreset(f);e.target.value="";}}/>
            <button onClick={()=>presetRef.current?.click()}>Abrir configuração</button></div>
          <div role="status" className="ht-status">{error||status||"A prévia é atualizada ao editar."}</div>
        </div></footer>
      </section>
    </div>
  </main>;
}
