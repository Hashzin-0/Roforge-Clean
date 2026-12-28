import {ImageLoadingReveal} from "@/components/ui/image-loading-reveal";

type Part="account"|"management"|"public"|"publications";

const bar=(size:"short"|"medium"|"long"|"control")=><span className={"profile-skeleton-bar "+size}/>;

export function ProfileSkeleton({part}:{part:Part}){
 return <div className={"profile-skeleton profile-skeleton-"+part} role="status" aria-busy="true">
  <span className="sr-only">{part==="publications"?"Buscando publicações do autor":part==="management"?"Abrindo as ferramentas da conta":"Preparando a área de perfil"}</span>
  {part==="public"?<div className="profile-hero" aria-hidden="true">
   <div className="profile-art profile-skeleton-banner"><ImageLoadingReveal profile/></div>
   <div className="profile-identity"><span className="profile-skeleton-avatar"><ImageLoadingReveal profile/></span><div>{bar("short")}{bar("long")}{bar("medium")}</div></div>
  </div>:part==="account"?<div aria-hidden="true" className="profile-skeleton-account-body">
   {bar("medium")}<div className="profile-skeleton-tabs">{bar("control")}{bar("control")}{bar("control")}</div>
   <div className="profile-state">{bar("short")}{bar("long")}{bar("control")}{bar("control")}</div>
  </div>:<div className="profile-state" aria-hidden="true">
   {bar("short")}{bar("long")}
   {part==="management"?<>{bar("control")}{bar("control")}</>:bar("medium")}
  </div>}
  {part==="public"&&<div aria-hidden="true"><div className="profile-skeleton-tabs">{bar("control")}{bar("control")}</div><div className="profile-state">{bar("short")}{bar("long")}{bar("medium")}</div></div>}
 </div>;
}

export function AccountSkeleton(){
 return <section className="account-hub profile-workspace">
  <header className="account-hub-heading profile-workspace-heading"><span className="profile-kicker">Roforge / Área pessoal</span><h1>Meu espaço</h1><p>Gerencie sua identidade, seus recursos e suas preferências.</p></header>
  <ProfileSkeleton part="account"/>
 </section>;
}
