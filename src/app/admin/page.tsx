import {ShieldCheck} from "lucide-react";
import {Suspense} from "react";
import {notFound} from "next/navigation";
import {AdminDashboard} from "@/components/admin/admin-dashboard";
import {AdminNavigation} from "@/components/admin/admin-navigation";
import {AdminSkeleton} from "@/components/admin/admin-skeleton";
import {TrainingPanel} from "@/components/admin/training-panel";
import {adminTab,adminTarget,adminTitle,canAccessAdminTab,type AdminSearch,type AdminTab} from "@/lib/admin/navigation";
import {adminClient} from "@/lib/server/community-phase4-core";
import {readAdminArea,readTrainingRuns} from "@/lib/server/admin-panel-data";
import {serverTeamSession,type StaffRole} from "@/lib/server/team-roles";

export const dynamic="force-dynamic";
export const metadata={title:"Administração — Roforge",robots:{index:false,follow:false}};

async function AdminArea({area,role,target}:{area:AdminTab;role:StaffRole;target?:string}){
 const db=adminClient();
 if(area==="training"){
  const initial=db?await readTrainingRuns(db,role).catch(()=>null):null;
  return <TrainingPanel initialRuns={initial}/>;
 }
 const initial=db?await readAdminArea(db,role,area).catch(()=>null):null;
 return <AdminDashboard area={area} role={role} initial={initial} target={target}/>;
}

const areaDescriptions:Record<AdminTab,string>={
 overview:"Acompanhe o que acontece no catálogo, na comunidade e na equipe.",
 submissions:"Revise publicações enviadas e dê o próximo destino a cada recurso.",
 reviews:"Confira avaliações da comunidade e as evidências anexadas.",
 versions:"Revise novas versões antes de atualizar o recurso publicado.",
 cases:"Examine ocorrências e registre a fundamentação de cada decisão.",
 appeals:"Responda a recursos e acompanhe as decisões já registradas.",
 reports:"Consulte denúncias e encaminhe os casos para revisão.",
 bans:"Consulte e gerencie restrições de conta conforme seu cargo.",
 users:"Encontre contas e revise as permissões de acesso.",
 members:"Gerencie cargos e acompanhe a equipe do Roforge.",
 applications:"Revise candidaturas e registre decisões sobre admissões.",
 openings:"Abra, acompanhe e encerre os processos seletivos.",
 announcements:"Crie e organize os anúncios exibidos no site.",
 training:"Acompanhe fila, checkpoints e avaliações dos motores.",
 privacy:"Acompanhe solicitações de privacidade e respostas aos titulares.",
 logs:"Consulte o histórico de ações administrativas.",
};

export default async function AdminPage({searchParams}:{searchParams:Promise<AdminSearch>}){
 const [session,query]=await Promise.all([serverTeamSession(),searchParams]);
 const area=adminTab(query.tab);
 if(!session||!area||!canAccessAdminTab(session.role,area))notFound();
 const target=area==="bans"?adminTarget(query.user):undefined;
 return <div className="admin-shell">
  <AdminNavigation area={area} role={session.role}/>
  <main className="admin-main" id="admin-area">
   <header className="admin-page-heading">
    <div className="admin-heading-copy"><span className="admin-kicker"><ShieldCheck size={14} aria-hidden="true"/> Painel de controle</span><h1>{adminTitle(area)}</h1>
     <p>{areaDescriptions[area]}</p>
    </div><span className="admin-heading-detail" aria-hidden="true"><ShieldCheck/></span>
   </header>
   <Suspense key={area+":"+target} fallback={<AdminSkeleton area={area} full/>}>
    <AdminArea area={area} role={session.role} target={target}/>
   </Suspense>
  </main>
 </div>;
}
