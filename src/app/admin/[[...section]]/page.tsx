import {TrainingPanel} from "@/components/admin/training-panel";
import {notFound} from "next/navigation";
import {AdminDashboard} from "@/components/admin/admin-dashboard";
import {roleRank,serverTeamSession} from "@/lib/server/team-roles";
export const dynamic="force-dynamic";
const sections:Record<string,number>={training:3,overview:1,submissions:1,reviews:1,versions:1,cases:2,appeals:2,reports:2,bans:2,users:3,members:3,applications:3,openings:3,announcements:3,privacy:3,logs:3};
type Props={params:Promise<{section?:string[]}>};
export async function generateMetadata(){return {title:"Administração — Roforge",robots:{index:false,follow:false}};}
export default async function AdminPage({params}:Props){
 const [session,{section}]=await Promise.all([serverTeamSession(),params]);
 const area=section?.[0]??"overview";
 if(!session||section&&section.length!==1||!sections[area]||roleRank(session.role)<sections[area])notFound();
 if(area==="training")return <TrainingPanel/>;
 return <AdminDashboard area={area} role={session.role}/>;
}
