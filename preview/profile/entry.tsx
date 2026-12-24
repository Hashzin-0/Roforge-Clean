import React,{useState,useEffect} from "react";
import {createRoot} from "react-dom/client";
import {AuthorProfile} from "../../src/components/community/author-profile";
import {AccountHub} from "../../src/components/profile/account-hub";
const original=window.fetch.bind(window);
const profile={id:"00000000-0000-4000-8000-000000000001",username:"criador",display_name:"Criador Roforge",avatar_url:null,banner_url:null,bio:"Desenvolvo interfaces e recursos para experiências Roblox.",links:[],institutional:false,can_manage:true,roforge_owner_only:false,can_assign_admin:false,assigned_admin_id:null,assigned_admin_can_transfer:false,can_transfer:false};
const publications=[{id:"demo",kind:"skill",slug:"exemplo",author:"Criador Roforge",authorUrl:"/perfil/criador",origin:"community",tags:["Roblox","UI","Interface"],category:"Design Roblox",title:"Interface interativa",description:"Referência demonstrativa de interface Roblox.",href:"#publicacoes",status:"approved",created_at:null}];
window.fetch=async(input,init)=>{
 const url=String(input);
 if(url.includes("/community/profiles/")){
  if(init?.method==="POST"){const image=URL.createObjectURL(init.body as Blob);const kind=new URL(url,location.origin).searchParams.get("kind");Object.assign(profile,{[kind==="avatar"?"avatar_url":"banner_url"]:image});return Response.json({url:image});}
  if(init?.method==="PATCH"){Object.assign(profile,JSON.parse(String(init.body)));return Response.json({ok:true});}
  const data={...profile,can_manage:url.endsWith("/me")};
  return Response.json({profile:data,publications,admin_options:[]});
 }
 return original(input,init);
};
function Preview(){
 const [view,setView]=useState<"private"|"public">("private");
 useEffect(()=>{const handler=(e:MouseEvent)=>{const a=(e.target as Element).closest("a");if(a?.getAttribute("href")==="/perfil/criador"){e.preventDefault();setView("public");}};document.addEventListener("click",handler);return()=>document.removeEventListener("click",handler);},[]);
 return <><header className="preview-header"><a href="#inicio">ROFORGE <small> / Prévia de perfil</small></a>
  <nav aria-label="Modo de prévia"><button aria-pressed={view==="private"} onClick={()=>setView("private")}>Área pessoal</button><button aria-pressed={view==="public"} onClick={()=>setView("public")}>Perfil público</button></nav></header>
  <main id="inicio">{view==="private"?<AccountHub/>:<div className="profile-workspace"><AuthorProfile username="criador"/></div>}</main>
  <footer>Prévia com dados demonstrativos. Alterações permanecem nesta sessão.</footer></>;
}
createRoot(document.getElementById("root")!).render(<Preview/>);
