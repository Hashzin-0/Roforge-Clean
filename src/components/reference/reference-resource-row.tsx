"use client";
import {lazy,Suspense} from "react";
import {useVisualExperience} from "@/lib/use-visual-experience";
import type {ReactNode} from "react";
import Link from "next/link";

const Visual=lazy(()=>import("./reference-resource-row-effects").then(m=>({default:m.ReferenceResourceRowEffects})));
type RowProps={href:string;index:number;title:string;description:string;children?:ReactNode;slingshot?:boolean};
export function ReferenceResourceRow(props:RowProps){
 const {gates}=useVisualExperience();
 const simple=<Link className="row resource-row rf-resource-quiet" href={props.href}>
  <small className="resource-index"><span className="resource-index-base">0{props.index+1}</span></small>
  <div className="resource-copy"><h3 className="resource-title"><span className="resource-title-base">{props.title}</span></h3><p>{props.description}</p></div>
  {props.slingshot?<span className="ar" aria-hidden="true">
   <svg className="morph-arrow" viewBox="0 0 80 66">
    <path className="morph-arrow-shadow" transform="translate(-4 3)" d="M7 29 L39 29 L31 21 L35 17 L54 31 L35 45 L31 41 L39 33 L7 33 Z"/>
    <path className="morph-arrow-shape" d="M7 29 L39 29 L31 21 L35 17 L54 31 L35 45 L31 41 L39 33 L7 33 Z"/>
   </svg>
  </span>:props.children}
 </Link>;
 return gates.ambientScene?<Suspense fallback={simple}><Visual {...props}/></Suspense>:simple;
}
