import React,{useState,type CSSProperties} from "react";
import Image from "next/image";
import {catalogPresentationUrl} from "@/components/catalog/catalog-presentation";
import type {CatalogShelfKind} from "@/lib/catalog-shelf-pagination";
const shapes={
 hud:3,inv:8,shop:2,pass:5,btn:1,dock:4,lens:1,tog:1,launch:1,fly:1,curt:5,count:1
} as const;
export type PreviewShape=keyof typeof shapes;
export function previewShape(kind:CatalogShelfKind,title:string,index:number):PreviewShape{
 const name=title.toLowerCase();
 if(name.includes("hud"))return "hud";
 if(name.includes("invent"))return "inv";
 if(name.includes("loja"))return "shop";
 if(name.includes("botão"))return "btn";
 if(kind==="assets")return (["inv","shop","lens","dock"] as const)[index%4];
 if(kind==="apis"||kind==="mcps")return (["dock","tog","lens"] as const)[index%3];
 if(kind==="skills")return (["hud","pass","btn","shop"] as const)[index%4];
 return (["pass","launch","fly","curt","count"] as const)[index%5];
}
export function ReferencePreview({shape,accent,big=false,image}:{shape:PreviewShape;accent:string;big?:boolean;image?:string}){
 const artwork=catalogPresentationUrl(image);
 const [failed,setFailed]=useState<string>();
 if(big&&artwork&&failed!==artwork)return <div className="pv big rf-dialog-artwork">
  <div className="preview-dialog-art"><Image src={artwork} width={960} height={540} unoptimized alt="" onError={()=>setFailed(artwork)}/></div>
 </div>;
 return <div className={`pv t-${shape}${big?" big":""}`} style={{"--rfref-acc":accent} as CSSProperties} aria-hidden="true">
  <div className="st">{Array.from({length:shapes[shape]},(_,i)=><i key={i}/>)}</div>
 </div>;
}
