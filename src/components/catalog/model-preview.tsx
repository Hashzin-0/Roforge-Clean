"use client";
import {createElement,useEffect,useState} from "react";

/** Carrega o renderer GLB apenas no browser, sem serviço externo nem uploads. */
export function ModelPreview({src,title}:{src:string;title:string}){
 const [ready,setReady]=useState(false),[error,setError]=useState(false);
 useEffect(()=>{let mounted=true;import("@google/model-viewer").then(()=>{if(mounted)setReady(true);}).catch(()=>{if(mounted)setError(true);});return ()=>{mounted=false;};},[]);
 if(error)return <p className="asset-preview-fallback">Não foi possível carregar o visualizador 3D neste dispositivo.</p>;
 return <div className="asset-model-wrap">{!ready&&<p>Preparando visualização 3D...</p>}{createElement("model-viewer",{src,alt:title,"camera-controls":true,"auto-rotate":true,"shadow-intensity":"1",loading:"lazy","interaction-prompt":"auto",style:{width:"100%",height:"min(65vh,560px)",background:"#11170f"}})}</div>;
}
