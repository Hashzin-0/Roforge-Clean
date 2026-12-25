"use client";
import React,{useLayoutEffect,useRef} from "react";
import {CatalogLazyArt} from "./catalog-lazy-art";
import {catalogPresentationTags,catalogPresentationUrl} from "./catalog-presentation";
import Link from "next/link";
import {catalogAuthorLinks} from "@/lib/catalog-author-links";
import {roundedPolygon} from "./contour-geometry";
import {Archive,Box,Braces,Bot,Cable,Layers3,ScrollText,ShieldCheck,UserRound} from "lucide-react";

export type CatalogCardPresentation={
 caption?:string;githubUrl?:string;author?:string;authorUrl?:string;avatarUrl?:string;tags?:string[];previewUrl?:string;
};
const glyphs=[Archive,Box,Braces,Bot,Cable,Layers3,ScrollText,ShieldCheck];
function glyphFor(href?:string){
 const parts=["/vault","/assets","/api","/agent","/mcp","/plugin","/diretriz","/jailbreak"];
 const index=parts.findIndex(part=>href?.includes(part));
 return glyphs[index<0?5:index];
}
/** Shared preview for catalog resources, including records without artwork. */
export function CatalogCardPreview({presentation,href,interactive=true,fullBleed=false}:{presentation:CatalogCardPresentation;href?:string;interactive?:boolean;fullBleed?:boolean}){
 const {caption,author,authorUrl,avatarUrl,tags=[],previewUrl}=presentation;

 const image=catalogPresentationUrl(previewUrl),avatar=catalogPresentationUrl(avatarUrl),profile=catalogAuthorLinks(author,authorUrl).profile;
 const Glyph=glyphFor(href);
 const preview=useRef<HTMLDivElement>(null),tagRail=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  const el=preview.current,tagsEl=tagRail.current;if(!el)return;
  if(fullBleed)return;
  const measure=()=>{
   const w=el.offsetWidth,h=el.offsetHeight;if(!w||!h)return;
   const cut=tagsEl?Math.ceil(tagsEl.offsetWidth+12):0;
   if(cut)el.style.setProperty("--tag-cut",cut+"px");
   const lower=cut?[{x:w,y:h-36},{x:w-cut+7,y:h-36},{x:w-cut,y:h-27},{x:w-cut,y:h}]:[{x:w,y:h}];
   const points=[{x:53,y:0},{x:w,y:0},...lower,{x:0,y:h},{x:0,y:53},{x:42,y:53},{x:53,y:42}];
   el.style.setProperty("--measured-art-shape",`path("${roundedPolygon(points,4)}")`);
  };
  measure();const observer=new ResizeObserver(measure);observer.observe(el);if(tagsEl)observer.observe(tagsEl);
  return()=>observer.disconnect();
 },[tags.length,fullBleed]);
 const initials=author?.trim().split(/\s+/).slice(0,2).map(word=>word[0]?.toUpperCase()).join("");
 const avatarFallback=initials||<UserRound size={18}/>;
 const illustration=<span className="rf-preview-geometry"><i/><i/><i/><Glyph size={42} strokeWidth={1.2}/></span>;
 const face=<span className="rf-preview-avatar">{avatar?<CatalogLazyArt src={avatar} kind="avatar" fallback={avatarFallback}/>:avatarFallback}</span>;
 return <div className={"rf-card-preview"+(tags.length?" has-tags":"")} ref={preview}>
  <div className="rf-preview-art" aria-hidden="true">
   {image?<CatalogLazyArt src={image} fallback={illustration}/>:illustration}
  </div>
  {href&&interactive&&<Link className="rf-preview-link" href={href} data-cinema-motion="open" aria-label="Abrir recurso"/>}
  {caption&&<div className="rf-preview-caption"><span>{caption}</span></div>}
  {!fullBleed&&author&&<div className="rf-preview-author" title={"Autor: "+author}>
   {profile?(profile.startsWith("/")?<Link href={profile} aria-label={"Perfil de "+author}>{face}</Link>:<a href={profile} target="_blank" rel="noopener noreferrer" aria-label={"Fonte do autor "+author}>{face}</a>):face}
  </div>}
  {!!tags.length&&<div className="rf-preview-tags" ref={tagRail} aria-label="Tags">{catalogPresentationTags(tags).map(tag=><span key={tag}>{tag}</span>)}</div>}
 </div>;
}
