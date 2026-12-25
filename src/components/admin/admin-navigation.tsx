"use client";

import Link from "next/link";
import {useEffect,useRef} from "react";
import {adminHref,visibleAdminTabs,type AdminTab} from "@/lib/admin/navigation";
import type {StaffRole} from "@/lib/team/role-rules";

const roles={owner:"Proprietário",admin:"Administrador",moderator:"Moderador",reviewer:"Revisor"};

export function AdminNavigation({area,role}:{area:AdminTab;role:StaffRole}){
 const rail=useRef<HTMLElement>(null);
 useEffect(()=>{
  const nav=rail.current, active=nav?.querySelector('[aria-current="page"]');
  if(!nav||!active||nav.scrollWidth<=nav.clientWidth)return;
  const before=nav.getBoundingClientRect(), selected=active.getBoundingClientRect();
  nav.scrollLeft+=selected.left-before.left-(before.width-selected.width)/2;
 },[area]);
 return <aside className="admin-sidebar">
  <div className="admin-sidebar-top">
   <Link href="/" className="admin-brand">ROFORGE <span>ADMIN</span></Link>
   <p>Conectado como <b>{roles[role]}</b></p>
   <Link href="/" className="admin-back">Voltar ao site</Link>
  </div>
  <nav ref={rail} aria-label="Abas administrativas">{visibleAdminTabs(role).map(([tab,title])=><Link
   key={tab} aria-current={area===tab?"page":undefined} className={area===tab?"selected":undefined}
   href={adminHref(tab)} prefetch={false}>{title}</Link>)}</nav>
 </aside>;
}
