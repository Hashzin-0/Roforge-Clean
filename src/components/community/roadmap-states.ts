export const roadmapStates=[
 {status:"planned",label:"Planejado"},
 {status:"in_progress",label:"Em andamento"},
 {status:"completed",label:"Concluído"},
 {status:"canceled",label:"Cancelado"},
] as const;

export function groupRoadmapStatuses<T extends {status:string}>(items:readonly T[]){
 const grouped=new Map<string,T[]>();
 for(const item of items){
  const group=grouped.get(item.status);
  if(group)group.push(item);
  else grouped.set(item.status,[item]);
 }
 return roadmapStates.flatMap(state=>{
  const entries=grouped.get(state.status);
  return entries?.length?[{...state,entries}]:[];
 });
}
