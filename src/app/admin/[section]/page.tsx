import {notFound,redirect} from "next/navigation";
import {adminTab,adminTarget,adminHref,canAccessAdminTab,type AdminSearch} from "@/lib/admin/navigation";
import {serverTeamSession} from "@/lib/server/team-roles";

export const dynamic="force-dynamic";

export default async function LegacyAdminLink({params,searchParams}:{params:Promise<{section:string}>;searchParams:Promise<AdminSearch>}){
 const [session,{section},query]=await Promise.all([serverTeamSession(),params,searchParams]);
 const tab=adminTab(section);
 if(!session||!tab||!canAccessAdminTab(session.role,tab))notFound();
 redirect(adminHref(tab,adminTarget(query.user)));
}
