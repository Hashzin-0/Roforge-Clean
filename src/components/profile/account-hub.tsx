"use client";
import Link from "next/link";
import {playCatalogFeedback} from "@/components/catalog/catalog-feedback";
import {useSearchParams,useRouter} from "next/navigation";
import {useAuthUser} from "@/lib/supabase/use-auth";
import {ProfileInteractions} from "./profile-interactions";
import {useOwnAvatar} from "./use-own-avatar";
import {ProfileFavicon} from "./profile-favicon";
import {UserRound,Heart,ShieldCheck,LockKeyhole,SlidersHorizontal} from "lucide-react";
import dynamic from "next/dynamic";
import {ProfileSkeleton} from "./profile-skeleton";

const fallback=()=> <ProfileSkeleton part="management"/>;
const AuthorProfile=dynamic(()=>import("@/components/community/author-profile").then(module=>module.AuthorProfile),{loading:fallback});
const WishList=dynamic(()=>import("@/components/catalog/wishlist-list").then(module=>module.WishList),{loading:fallback});
const SecurityCenterPage=dynamic(()=>import("@/components/security/security-center-ui").then(module=>module.SecurityCenterPage),{loading:fallback});
const VisualSettings=dynamic(()=>import("./visual-settings").then(module=>module.VisualSettings),{loading:fallback});
const DiscordConnection=dynamic(()=>import("./discord-connection").then(module=>module.DiscordConnection),{loading:fallback});
const PrivacyDashboard=dynamic(()=>import("@/components/security/privacy-dashboard").then(module=>module.PrivacyDashboard),{loading:fallback});
type SectionId="perfil"|"desejos"|"seguranca"|"privacidade"|"interface";
const sections=[
 {id:"perfil" as const,title:"Meu perfil",Icon:UserRound,summary:"Identidade, publicações e informações públicas"},
 {id:"desejos" as const,title:"Desejos",Icon:Heart,summary:"Lançamentos que você acompanha"},
 {id:"seguranca" as const,title:"Segurança",Icon:ShieldCheck,summary:"Restrições, recursos e proteção"},
 {id:"interface" as const,title:"Interface",Icon:SlidersHorizontal,summary:"Modo visual, animações e volume de feedback"},
 {id:"privacidade" as const,title:"Privacidade",Icon:LockKeyhole,summary:"Preferências e direitos sobre dados"}
];
export function AccountHub(){
 const router=useRouter(),params=useSearchParams(),{user,loading}=useAuthUser();
 const selected=sections.find(s=>s.id===params.get("tab"))?.id??"perfil";
 function select(id:SectionId){playCatalogFeedback("next");router.replace(id==="perfil"?"/perfil":"/perfil?tab="+id,{scroll:false});}
 const avatar=useOwnAvatar(user?.id,user?.user_metadata?.avatar_url);
 return <section className="account-hub profile-workspace"><ProfileInteractions/><ProfileFavicon avatar={avatar}/>
  <header className="account-hub-heading profile-workspace-heading">
   <span className="profile-kicker">Roforge / Área pessoal</span>
   <h1>Meu espaço</h1><p>Gerencie sua identidade, seus recursos e suas preferências.</p>
  </header>
  {loading?<ProfileSkeleton part="account"/>:!user?(selected==="interface"?<VisualSettings visualOnly/>:
   <div className="profile-state"><strong>Entre para acessar seu perfil</strong><p>Utilize o botão de acesso no cabeçalho.</p>
    <Link href="/perfil?tab=interface">Preferências de interface</Link> <Link href="/catalogo">Explorar catálogo</Link></div>):<>
   <p className="account-hub-identity">{user.email}</p>
   <nav className="profile-workspace-nav" aria-label="Seções da área pessoal">
    {sections.map(({id,title,Icon,summary})=><button type="button" key={id} onClick={()=>select(id)} aria-current={selected===id?"page":undefined} title={summary}>
     <Icon size={19}/><span>{title}</span>
    </button>)}
   </nav>
   <div className="account-hub-content profile-workspace-content" data-profile-panel={selected} key={selected}>
    {selected==="perfil"?<AuthorProfile username="me"/>:selected==="desejos"?<section><h2>Lista de desejos</h2><WishList/></section>:selected==="seguranca"?<><SecurityCenterPage/><DiscordConnection/></>:selected==="interface"?<VisualSettings/>:<PrivacyDashboard/>}
   </div>
  </>}
 </section>;
}
