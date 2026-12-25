"use client";

import {useEffect,useState} from "react";
import {safePublicHttps} from "@/lib/catalog-author-links";
import {OWN_AVATAR_CHANGED,profilePath,profileRequest,type OwnAvatarUpdate} from "./profile-request";

/** Prefer the Roforge profile over stale Google account metadata. */
export function useOwnAvatar(id:string|undefined,providerAvatar:unknown){
 const [state,setState]=useState<OwnAvatarUpdate>();
 useEffect(()=>{
  if(!id)return;
  let live=true,changed=false;
  const update=(event:Event)=>{
   const detail=(event as CustomEvent<OwnAvatarUpdate>).detail;
   if(detail?.id!==id)return;
   const url=safePublicHttps(detail.url);if(!url)return;
   changed=true;setState({id,url});
  };
  window.addEventListener(OWN_AVATAR_CHANGED,update);
  void profileRequest(profilePath("me")+"?section=identity").then((value:unknown)=>{
   if(!live||changed||!value||typeof value!=="object"||!("profile" in value))return;
   const profile=value.profile;
   if(!profile||typeof profile!=="object"||!("id" in profile)||profile.id!==id||!("avatar_url" in profile))return;
   const url=safePublicHttps(profile.avatar_url);
   if(url)setState({id,url});
  }).catch(()=>{/* OAuth photo remains available if the profile service is unavailable. */});
  return()=>{live=false;window.removeEventListener(OWN_AVATAR_CHANGED,update);};
 },[id]);
 return id&&state?.id===id?state.url:safePublicHttps(providerAvatar);
}
