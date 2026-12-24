"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
export type Announcement={id:string;title:string;body:string;href:string;priority:number};
export function AnnouncementCarousel({announcements}:{announcements:Announcement[]}){
 const [index,setIndex]=useState(0);
 const [items,setItems]=useState<Announcement[]>(announcements);
 useEffect(()=>{
  const controller=new AbortController();
  fetch("/api/v1/announcements",{cache:"no-store",signal:controller.signal})
   .then(response=>response.ok?response.json():null)
   .then(data=>{if(!controller.signal.aborted&&Array.isArray(data?.announcements)&&data.announcements.length)setItems(data.announcements);})
   .catch(()=>{});
  return ()=>controller.abort();
 },[]);
 useEffect(()=>{
  if(items.length<2)return;
  const t=window.setInterval(()=>setIndex(i=>(i+1)%items.length),7000);
  return ()=>window.clearInterval(t);
 },[items.length]);
 if(!items.length)return null;
 const item=items[index%items.length];
 return <section className="announcement-carousel" aria-label="Quadro de anúncios Roforge">
  <div className="announcement-top"><span><span className="announcement-dot"/> NOVIDADES ROFORGE</span><span>{index+1} / {items.length}</span></div>
  <div className="announcement-body" aria-live="polite" aria-atomic="true"><strong>{item.title}</strong><p>{item.body}</p><Link href={item.href}>Saiba mais <span aria-hidden="true">↗</span></Link></div>
  {items.length>1&&<div className="announcement-controls">{items.map((x,i)=><button key={x.id} aria-label={"Mostrar anúncio "+(i+1)} aria-current={index===i?"true":undefined} className={index===i?"selected":""} onClick={()=>setIndex(i)}/>)}</div>}
 </section>;
}
