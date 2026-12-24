"use client";
import {useCallback,useEffect,useState} from "react";
import {Heart} from "lucide-react";
import {supabaseBrowser} from "@/lib/supabase/client";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {availabilityLabel,type Availability} from "@/lib/resource-lifecycle";
export function WishButton({resourceKey,availability}:{resourceKey:string;availability:Availability}){
 const {user,loading}=useAuthUser();
 const [wished,setWished]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const load=useCallback(async()=>{
  if(!user)return;
  try{
   const {data:{session}}=await supabaseBrowser().auth.getSession();if(!session)return;
   const res=await fetch("/api/v1/wishlist?resource_key="+encodeURIComponent(resourceKey),{headers:{Authorization:"Bearer "+session.access_token},cache:"no-store"});
   if(res.ok){const data=await res.json();setWished(Boolean(data.wished));}
  }catch{/* Read failures do not imply a wish is saved. */}
 },[user,resourceKey]);
 useEffect(()=>{void load();},[load]);
 if(availability==="available")return null;
 async function toggle(){
  if(!user)return;
  setBusy(true);setError("");
  try{
   const {data:{session}}=await supabaseBrowser().auth.getSession();
   if(!session)throw new Error("Entre novamente para continuar.");
   const res=await fetch("/api/v1/wishlist",{method:wished?"DELETE":"PUT",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({resource_key:resourceKey})});
   const data=await res.json();
   if(!res.ok)throw new Error(data.error==="ALREADY_RELEASED"?"Este recurso já foi lançado.":String(data.error??"Não foi possível atualizar desejos."));
   setWished(Boolean(data.wished));
  }catch(e){setError(e instanceof Error?e.message:"Erro ao atualizar desejos");}
  finally{setBusy(false);}
 }
 return <div className="wish-control"><button type="button" className="button-secondary" disabled={busy||loading||!user} onClick={()=>void toggle()} aria-pressed={wished}>
  <Heart size={16} fill={wished?"currentColor":"none"}/>{wished?"Na sua lista de desejos":"Adicionar aos desejos"}
 </button>{!loading&&!user&&<small>Entre com Google para acompanhar este lançamento.</small>}
 {wished&&<small>Você será notificado quando este recurso for lançado.</small>}
 {error&&<small role="alert">{error}</small>}</div>;
}
export function AvailabilityNotice({availability,resourceKey}:{availability:Availability;resourceKey:string}){
 if(availability==="available")return null;
 return <section className="availability-notice" aria-label="Disponibilidade do recurso">
  <strong>{availabilityLabel(availability)}</strong>
  <p>Este recurso possui página, documentação e roadmap, mas ainda não pode ser baixado ou instalado no Roforge.</p>
  <WishButton resourceKey={resourceKey} availability={availability}/>
 </section>;
}
