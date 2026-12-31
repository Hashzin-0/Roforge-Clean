"use client";

import {lazy,Suspense,useEffect,useRef,useState} from "react";
import {supabaseBrowser} from "@/lib/supabase/client";
import type {Session} from "@supabase/supabase-js";

// The control, CSS and icons are fetched only when the authorized branch
// renders. A client session merely tells us whether checking is worthwhile;
// it never grants authorization.
const Control=lazy(()=>import("./admin-virada-preview-control").then(m=>({default:m.AdminViradaPreviewControl})));
const ENDPOINT="/api/v1/admin/virada-preview";
const identityOf=(session:Session|null)=>session?.user?session.user.id+":"+(session.expires_at??0):null;

async function authorized(identity:string,signal:AbortSignal):Promise<boolean>{
  try{
    // Supabase validates the bearer in the endpoint. Read it only for this
    // fetch; never retain it in React state, preferences or logging.
    const {data:{session},error}=await supabaseBrowser().auth.getSession();
    if(error||!session||identityOf(session)!==identity||signal.aborted)return false;
    const response=await fetch(ENDPOINT,{
      method:"GET",credentials:"same-origin",cache:"no-store",redirect:"error",signal,
      headers:{Authorization:"Bearer "+session.access_token},
    });
    return response.status===204;
  }catch{return false;}
}

/** Local preview only. This gate neither changes seasonal preferences nor
 * broadcasts any event. Authorization is checked again before each burst. */
export function AdminViradaPreview({onPreview}:{onPreview:()=>void}){
  const [identity,setIdentity]=useState<string|null>(null);
  const [verifiedIdentity,setVerifiedIdentity]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  const identityRef=useRef<string|null>(null);
  const clickAbort=useRef<AbortController|null>(null);
  const checkAbort=useRef<AbortController|null>(null);
  const pending=useRef(false);
  useEffect(()=>{
    const auth=supabaseBrowser().auth;
    const subscription=auth.onAuthStateChange((_event,session)=>{
      // No request inside Supabase's auth callback: it can hold an auth lock.
      // Invalidate references synchronously so even late, in-flight responses
      // cannot invoke preview after account change or logout.
      const next=identityOf(session);
      if(next!==identityRef.current){
        identityRef.current=next;
        clickAbort.current?.abort();checkAbort.current?.abort();
        setVerifiedIdentity(null);setIdentity(next);
      }
    });
    return ()=>{
      identityRef.current=null;
      subscription.data.subscription.unsubscribe();
      clickAbort.current?.abort();checkAbort.current?.abort();
    };
  },[]);
  useEffect(()=>{
    setVerifiedIdentity(null);
    clickAbort.current?.abort();clickAbort.current=null;pending.current=false;setBusy(false);
    if(!identity)return;
    const controller=new AbortController();checkAbort.current=controller;
    void authorized(identity,controller.signal).then(ok=>{
      if(ok&&!controller.signal.aborted&&identityRef.current===identity)setVerifiedIdentity(identity);
    });
    return ()=>{controller.abort();clickAbort.current?.abort();};
  },[identity]);
  const preview=async()=>{
    if(!identity||verifiedIdentity!==identity||identityRef.current!==identity||pending.current)return;
    pending.current=true;setBusy(true);
    const controller=new AbortController();clickAbort.current=controller;
    try{
      const allowed=await authorized(identity,controller.signal);
      if(controller.signal.aborted||identityRef.current!==identity)return;
      if(allowed)onPreview();
      else setVerifiedIdentity(null);
    }finally{
      if(!controller.signal.aborted&&identityRef.current===identity){pending.current=false;setBusy(false);}
      if(clickAbort.current===controller)clickAbort.current=null;
    }
  };
  if(!identity||verifiedIdentity!==identity)return null;
  return <Suspense fallback={null}><Control busy={busy} onPreview={()=>void preview()}/></Suspense>;
}

