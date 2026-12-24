"use client";
import React from "react";
import {useRef} from "react";
import {ChevronLeft,ChevronRight} from "lucide-react";
export type FilterOption={id:string;label:string;count?:number};
type Props={title:string;value:string;options:FilterOption[];onChange:(value:string)=>void};
export function FilterCarousel({title,value,options,onChange}:Props){
 const track=useRef<HTMLDivElement>(null);
 return <section className="filter-carousel" aria-label={title}><div className="filter-carousel-head"><strong>{title}</strong><div className="carousel-arrows"><button type="button" aria-label={"Deslizar "+title+" para trás"} onClick={()=>track.current?.scrollBy({left:-260,behavior:"smooth"})}><ChevronLeft size={18}/></button><button type="button" aria-label={"Deslizar "+title+" para frente"} onClick={()=>track.current?.scrollBy({left:260,behavior:"smooth"})}><ChevronRight size={18}/></button></div></div><div className="filter-carousel-track" ref={track}>{options.map(option=><button type="button" key={option.id} className={"filter-carousel-item"+(value===option.id?" selected":"")} aria-pressed={value===option.id} onClick={()=>onChange(option.id)}><span>{option.label}</span>{option.count!==undefined&&<small>{option.count}</small>}</button>)}</div></section>;
}
