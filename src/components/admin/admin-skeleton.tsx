import type {AdminTab} from "@/lib/admin/navigation";

function Lines({kind}:{kind:"record"|"stat"|"field"}){
 return <div className={"admin-skeleton-shape admin-skeleton-"+kind}>
  <i/><i/><i/>
 </div>;
}
export function AdminSkeleton({area,full=false}:{area:AdminTab;full?:boolean}){
 const stat=area==="overview";
 return <div className="admin-skeleton" role="status" aria-label="Atualização do painel" aria-busy="true" data-admin-skeleton={area}>
  <div aria-hidden="true">
   {full&&area!=="training"&&["bans","users","members","cases","appeals","announcements","privacy"].includes(area)&&
    <div className="admin-skeleton-fields"><Lines kind="field"/><Lines kind="field"/></div>}
   {full&&area==="training"&&<div className="admin-skeleton-fields">{Array.from({length:6},(_,i)=><Lines key={i} kind="field"/>)}</div>}
   <div className={stat?"admin-stat-grid":"admin-skeleton-list"}>
    {Array.from({length:stat?6:3},(_,i)=><Lines key={i} kind={stat?"stat":"record"}/>)}
   </div>
  </div>
 </div>;
}
