"use client";

import Link from "next/link";
import {Activity,Archive,BookOpenText,BrainCircuit,ChevronLeft,FileClock,FileStack,Flag,FolderKanban,Gavel,LayoutDashboard,LockKeyhole,Megaphone,ShieldAlert,ShieldCheck,Star,UserCheck,Users,type LucideIcon} from "lucide-react";
import {useEffect,useRef} from "react";
import {adminHref,visibleAdminTabs,type AdminTab} from "@/lib/admin/navigation";
import type {StaffRole} from "@/lib/team/role-rules";
import {BeveledTabStroke} from "@/components/catalog/beveled-tab-stroke";

const roles={owner:"Proprietário",admin:"Administrador",moderator:"Moderador",reviewer:"Revisor"};
const groups=[
 {label:"Painel",tabs:["overview"]},
 {label:"Catálogo",tabs:["submissions","reviews","versions"]},
 {label:"Segurança",tabs:["cases","appeals","reports","bans"]},
 {label:"Pessoas",tabs:["users","members","applications","openings"]},
 {label:"Operações",tabs:["announcements","training","privacy","logs"]},
] as const satisfies ReadonlyArray<{label:string;tabs:readonly AdminTab[]}>;
const icons:Record<AdminTab,LucideIcon>={
 overview:LayoutDashboard,submissions:FileStack,reviews:Star,versions:FileClock,cases:ShieldAlert,
 appeals:Gavel,reports:Flag,bans:LockKeyhole,users:Users,members:ShieldCheck,
 applications:UserCheck,openings:FolderKanban,announcements:Megaphone,training:BrainCircuit,privacy:Archive,logs:Activity,
};

export function AdminNavigation({area,role}:{area:AdminTab;role:StaffRole}){
 const rail=useRef<HTMLElement>(null);
 useEffect(()=>{
  const nav=rail.current,active=nav?.querySelector('[aria-current="page"]');
  if(!nav||!active||nav.scrollWidth<=nav.clientWidth)return;
  const parent=nav.getBoundingClientRect(),selected=active.getBoundingClientRect();
  nav.scrollLeft+=selected.left-parent.left-(parent.width-selected.width)/2;
 },[area]);
 const available=new Map(visibleAdminTabs(role).map(([tab,title])=>[tab,title]));
 return <aside className="admin-sidebar">
  <div className="admin-sidebar-top">
   <span className="admin-lockup"><span className="admin-lockup-mark"><ShieldCheck size={17} aria-hidden="true"/></span><strong>Administração</strong></span>
   <span className="admin-role" aria-label={"Seu cargo: "+roles[role]}><span aria-hidden="true"/>{roles[role]}</span>
  </div>
  <nav ref={rail} aria-label="Abas administrativas">{groups.map(group=>{
   const tabs=group.tabs.filter(tab=>available.has(tab));
   if(!tabs.length)return null;
   return <div className="admin-nav-group" key={group.label}>
    <span className="admin-nav-caption">{group.label}</span>
    {tabs.map(tab=>{
     const Icon=icons[tab]??BookOpenText;
     return <Link key={tab} aria-current={area===tab?"page":undefined}
      href={adminHref(tab)} prefetch={false}><Icon size={16} aria-hidden="true"/>{available.get(tab)}
      <BeveledTabStroke cut={8} outer/>
     </Link>;
    })}
   </div>;
  })}</nav>
  <Link href="/" className="admin-back"><ChevronLeft size={16} aria-hidden="true"/>Voltar ao site</Link>
 </aside>;
}
