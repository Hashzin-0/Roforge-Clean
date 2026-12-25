"use client";

import {useEffect} from "react";
import {safePublicHttps} from "@/lib/catalog-author-links";

/** Keep this document-local; cleanup restores route metadata on soft navigation. */
export function ProfileFavicon({avatar}:{avatar:string|null|undefined}){
 useEffect(()=>{
  const href=safePublicHttps(avatar);
  if(!href)return;
  const icon=document.createElement("link");
  icon.rel="icon";icon.setAttribute("sizes","any");icon.href=href;
  icon.dataset.profileFavicon="";
  document.head.append(icon);
  return()=>icon.remove();
 },[avatar]);
 return null;
}
