import {adminClient} from "@/lib/server/community-phase4-core";
import type {Announcement} from "@/components/home/announcement-carousel";
const fallback:Announcement[]=[{id:"news-default",title:"Novidades do Roforge",body:"Explore o editor e o catálogo comunitário de ferramentas para Roblox.",href:"/catalogo",priority:0}];
export async function getHomeAnnouncements():Promise<Announcement[]>{
 const db=adminClient();if(!db)return fallback;
 try{
  const [news,recruitment]=await Promise.all([
   db.from("team_announcements").select("id,title,body,href,priority").eq("active",true).order("priority",{ascending:false}).limit(12),
   db.from("team_recruitment_openings").select("role").eq("is_open",true).order("role")
  ]);
  if(news.error||recruitment.error)return fallback;
  const roles=(recruitment.data??[]).map(x=>x.role==="admin"?"Administrador":x.role==="moderator"?"Moderador":"Revisor");
  return roles.length?[{id:"recruitment",title:"Faça parte da equipe Roforge",body:"Processo seletivo aberto para "+roles.join(", ")+". Candidate-se para o cargo desejado.",href:"/equipe",priority:100},...(news.data??[])]:news.data?.length?news.data:fallback;
 }catch{return fallback;}
}
