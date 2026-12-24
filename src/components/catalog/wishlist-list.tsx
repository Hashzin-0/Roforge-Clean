"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {supabaseBrowser} from "@/lib/supabase/client";
import {availabilityLabel,type Availability} from "@/lib/resource-lifecycle";
type Row={key:string;title:string;url:string;availability:Availability;description:string};
export function WishList(){
 const {user,loading}=useAuthUser(),[rows,setRows]=useState<Row[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{
  if(!user)return;
  let active=true;
  async function load(){
   setBusy(true);
   try{
    const {data:{session}}=await supabaseBrowser().auth.getSession();if(!session)return;
    const res=await fetch("/api/v1/wishlist",{headers:{Authorization:"Bearer "+session.access_token},cache:"no-store"});
    const json=await res.json();
    if(!res.ok)throw new Error(String(json.error??"Falha ao carregar lista"));
    if(active)setRows(json.results??[]);
   }catch(e){if(active)setError(e instanceof Error?e.message:"Lista indisponível");}
   finally{if(active)setBusy(false);}
  }
  void load();return()=>{active=false;};
 },[user]);
 if(loading)return <p>Verificando sessão...</p>;
 if(!user)return <p>Entre com Google pelo cabeçalho para consultar sua lista de desejos.</p>;
 return <div className="wish-list">{error&&<p role="alert">{error}</p>}{busy&&<p>Carregando...</p>}
 {!busy&&rows.length===0&&<p>Você ainda não acompanha nenhum recurso em desenvolvimento ou em breve.</p>}
 {rows.map(row=><article className="resource-card" key={row.key}><span className="availability-tag">{availabilityLabel(row.availability)}</span><h2><Link href={row.url}>{row.title}</Link></h2><p>{row.description}</p><Link href={row.url} className="resource-card-link">Ver roadmap e detalhes</Link></article>)}</div>;
}
