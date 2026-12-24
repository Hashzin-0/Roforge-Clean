"use client";
import {useState,type CSSProperties} from "react";
import Link from "next/link";
import {ArrowUpRight,Box,Layers3,Image as ImageIcon,PanelTop,Eye,EyeOff,MousePointer2,SlidersHorizontal} from "lucide-react";

const tools=[
 {label:"Interfaces",Icon:PanelTop},{label:"Engine 3D",Icon:Box},
 {label:"Assets",Icon:ImageIcon},{label:"Camadas",Icon:Layers3}
] as const;
const layers=["Banner","Título","Botões","Fundo"] as const;
const palettes=["#a9d878","#78b9d9","#d9a36e","#b8a1eb"];

export function HomeCinema(){
 const [tool,setTool]=useState(0);
 const [selected,setSelected]=useState(0);
 const [visible,setVisible]=useState([true,true,true,true]);
 const [angle,setAngle]=useState(18);
 const [asset,setAsset]=useState(0);
 return <section className="studio-hero" aria-labelledby="studio-heading" style={{"--studio-accent":palettes[tool]} as CSSProperties}>
  <div className="studio-sky" aria-hidden="true"/>
  <div className="studio-intro">
   <span className="studio-eyebrow"><i/> ROFORGE / CREATIVE STUDIO</span>
   <h1 id="studio-heading">Construa o<br/><em>impossível.</em></h1>
   <p>Crie interfaces, explore ferramentas e dê vida às suas experiências Roblox.</p>
   <div className="studio-cta"><Link href="/engines?tab=interfaces">Abrir editor <ArrowUpRight size={17}/></Link><Link href="/catalogo">Explorar biblioteca <ArrowUpRight size={16}/></Link></div>
  </div>
  <div className="studio-console">
   <div className="studio-toolbar" aria-label="Módulos do canvas">
    {tools.map(({label,Icon},i)=><button key={label} type="button" title={label} aria-label={label} aria-pressed={tool===i} onClick={()=>{setTool(i);setSelected(0)}}><Icon size={20}/></button>)}
   </div>
   <div className="studio-screen">
    <div className="studio-screen-top"><span className="studio-led"/> UI CANVAS <span className="studio-screen-status">● LIVE</span></div>
    <div className="studio-viewport" data-mode={tool} style={{"--angle":angle+"deg"} as CSSProperties}>
     {tool===2?<div className="studio-assets" data-asset={asset} aria-label="Prévia de formas">{[Box,ImageIcon,Layers3,PanelTop].map((Icon,i)=><button key={i} type="button" aria-label={["Volume","Imagem","Camadas","Painel"][i]} aria-pressed={asset===i} onClick={()=>setAsset(i)}><Icon size={32}/></button>)}</div>:
      <div className="studio-artboard" data-layers={tool===3}>
       {visible[3]&&<div className={"studio-layer studio-bg "+(tool===3&&selected===3?"selected":"")}/>}
       {visible[0]&&<div className={"studio-layer studio-banner "+(tool===3&&selected===0?"selected":"")}><div className="studio-sun"/><div className="studio-mountains"/></div>}
       {visible[1]&&<div className={"studio-layer studio-title "+(tool===3&&selected===1?"selected":"")}>WORLD<br/>BUILDER</div>}
       {visible[2]&&<div className={"studio-layer studio-buttons "+(tool===3&&selected===2?"selected":"")}><i/><i/></div>}
      </div>}
     <MousePointer2 className="studio-pointer" size={20}/>
    </div>
    <div className="studio-screen-bottom">
     {tool===3?<div className="studio-layer-list">{layers.map((name,i)=><div key={name}><button type="button" aria-pressed={selected===i} onClick={()=>setSelected(i)}>{name}</button><button type="button" aria-label={(visible[i]?"Ocultar ":"Mostrar ")+name} onClick={()=>setVisible(v=>v.map((x,j)=>j===i?!x:x))}>{visible[i]?<Eye size={14}/>:<EyeOff size={14}/>}</button></div>)}</div>:
      tool===1?<label className="studio-angle"><SlidersHorizontal size={14}/> Perspectiva <input type="range" min="0" max="40" value={angle} onChange={e=>setAngle(Number(e.target.value))}/></label>:
      <span>{tool===2?"Biblioteca de formas":"Canvas 2D · Prévia de interface"}</span>}
    </div>
   </div>
  </div>
 </section>;
}
