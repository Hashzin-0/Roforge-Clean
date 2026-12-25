import {roleRank,type StaffRole} from "@/lib/team/role-rules";

export const ADMIN_TABS=[
 ["overview","Visão geral",1],["submissions","Publicações",1],["reviews","Avaliações",1],
 ["versions","Versões",1],["cases","Casos de segurança",2],["appeals","Recursos",2],["reports","Denúncias",2],
 ["bans","Banimentos",2],["users","Usuários",3],["members","Equipe",3],
 ["applications","Candidaturas",3],["openings","Processos seletivos",3],["announcements","Anúncios",3],
 ["training","Treinamento IA",3],["privacy","Privacidade",3],["logs","Auditoria",3]
] as const;
export type AdminTab=typeof ADMIN_TABS[number][0];
export type DashboardTab=Exclude<AdminTab,"training">;
export type AdminSearch=Record<string,string|string[]|undefined>;
export type AdminRow=Record<string,unknown>;
export type AdminData={counts?:Record<string,number>;results?:AdminRow[]};

export function adminTab(value:string|string[]|undefined):AdminTab|null {
 if(value===undefined)return "overview";
 return ADMIN_TABS.find(([key])=>key===value)?.[0]??null;
}
export function visibleAdminTabs(role:StaffRole){
 return ADMIN_TABS.filter(([, ,minimum])=>roleRank(role)>=minimum);
}
export function canAccessAdminTab(role:StaffRole,tab:AdminTab){
 return visibleAdminTabs(role).some(([key])=>key===tab);
}
export function adminTitle(tab:AdminTab){
 return ADMIN_TABS.find(([key])=>key===tab)?.[1]??"Visão geral";
}
export function adminTarget(value:string|string[]|undefined):string|undefined {
 return typeof value==="string"&&/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(value)?value:undefined;
}
export function adminHref(tab:AdminTab,user?:string){
 const query=new URLSearchParams({tab});
 const target=tab==="bans"?adminTarget(user):undefined;
 if(target)query.set("user",target);
 return "/admin?"+query.toString();
}
