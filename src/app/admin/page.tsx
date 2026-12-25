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

export default async function AdminPage({searchParams}:{searchParams:Promise<AdminSearch>}){
 const [session,query]=await Promise.all([serverTeamSession(),searchParams]);
 const area=adminTab(query.tab);
 if(!session||!area||!canAccessAdminTab(session.role,area))notFound();
 const target=area==="bans"?adminTarget(query.user):undefined;
 return <div className="admin-shell">
  <AdminNavigation area={area} role={session.role}/>
  <main className="admin-main" id="admin-area">
   <header className="admin-page-heading">
    <div><span className="admin-kicker">CENTRAL DE GESTÃO</span><h1>{adminTitle(area)}</h1>
     <p>{area==="training"?"Fila, checkpoints e avaliações dos pipelines disponíveis.":"Operações protegidas, com histórico de decisões e controle por cargo."}</p>
    </div>
   </header>
   <Suspense key={area+":"+target} fallback={<AdminSkeleton area={area} full/>}>
    <AdminArea area={area} role={session.role} target={target}/>
   </Suspense>
  </main>
 </div>;
}
