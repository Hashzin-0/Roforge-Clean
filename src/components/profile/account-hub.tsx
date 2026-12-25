"use client";
import Link from "next/link";
import {playCatalogFeedback} from "@/components/catalog/catalog-feedback";
import {useSearchParams,useRouter} from "next/navigation";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {UserRound,Heart,ShieldCheck,LockKeyhole,SlidersHorizontal} from "lucide-react";
import {AuthorProfile} from "@/components/community/author-profile";
import {WishList} from "@/components/catalog/wishlist-list";
import {SecurityCenterPage} from "@/components/security/security-center-ui";
import {VisualSettings} from "@/components/profile/visual-settings";
import {DiscordConnection} from "@/components/profile/discord-connection";
import {PrivacyDashboard} from "@/components/security/privacy-dashboard";
type SectionId="perfil"|"desejos"|"seguranca"|"privacidade"|"interface";
const sections=[
 {id:"perfil" as const,title:"Meu perfil",Icon:UserRound,summary:"Identidade, publicações e informações públicas"},
 {id:"desejos" as const,title:"Desejos",Icon:Heart,summary:"Lançamentos que você acompanha"},
 {id:"seguranca" as const,title:"Segurança",Icon:ShieldCheck,summary:"Restrições, recursos e proteção"},
 {id:"interface" as const,title:"Interface",Icon:SlidersHorizontal,summary:"Animações e volume de feedback"},
 {id:"privacidade" as const,title:"Privacidade",Icon:LockKeyhole,summary:"Preferências e direitos sobre dados"}
];
export function AccountHub(){
 const router=useRouter(),params=useSearchParams(),{user,loading}=useAuthUser();
 const selected=sections.find(s=>s.id===params.get("tab"))?.id??"perfil";
 function select(id:SectionId){playCatalogFeedback("next");router.replace(id==="perfil"?"/perfil":"/perfil?tab="+id,{scroll:false});}
 return <section className="account-hub profile-workspace">
  <header className="account-hub-heading profile-workspace-heading">
   <span className="profile-kicker">Roforge / Área pessoal</span>
   <h1>Meu espaço</h1><p>Gerencie sua identidade, seus recursos e suas preferências.</p>
  </header>
  {loading?<p role="status">Verificando sessão…</p>:!user?<div className="profile-state"><strong>Entre para acessar seu perfil</strong><p>Utilize o botão de acesso no cabeçalho.</p><Link href="/catalogo">Explorar catálogo</Link></div>:<>
   <p className="account-hub-identity">{user.email}</p>
   <nav className="profile-workspace-nav" aria-label="Seções da área pessoal">
    {sections.map(({id,title,Icon,summary})=><button type="button" key={id} onClick={()=>select(id)} aria-current={selected===id?"page":undefined} title={summary}>
     <Icon size={19}/><span>{title}</span>
    </button>)}
   </nav>
   <div className="account-hub-content profile-workspace-content" key={selected}>
    {selected==="perfil"?<AuthorProfile username="me"/>:selected==="desejos"?<section><h2>Lista de desejos</h2><WishList/></section>:selected==="seguranca"?<><SecurityCenterPage/><DiscordConnection/></>:selected==="interface"?<VisualSettings/>:<PrivacyDashboard/>}
   </div>
  </>}
 </section>;
}
