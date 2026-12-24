export const ROLES=["reviewer","moderator","admin","owner"] as const;
export type StaffRole=typeof ROLES[number];
export const roleRank=(role:string|null|undefined)=>role==="owner"?4:role==="admin"?3:role==="moderator"?2:role==="reviewer"?1:0;
export const isAbove=(actor:string|null,target:string|null)=>roleRank(actor)>roleRank(target);
export const canManageRole=(actor:StaffRole,target:string)=>roleRank(actor)>=3&&isAbove(actor,target)&&target!=="owner";

/** Aggregate active penalties without accidentally downgrading a stronger sanction. */
export function derivePenaltyState(penalties:Array<{ends_at:string|null}>,now=Date.now()){
 const active=penalties.filter(p=>!p.ends_at||Date.parse(p.ends_at)>now);
 return {permanently_banned:active.some(p=>!p.ends_at),
  banned_until:active.filter(p=>p.ends_at).map(p=>p.ends_at!).sort((a,b)=>Date.parse(b)-Date.parse(a))[0]??null};
}
