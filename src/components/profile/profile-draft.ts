import {profilePath} from "./profile-request";

type PublicLink={label:string;url:string};
type Target={institutional:boolean;username:string;can_assign_admin:boolean;can_transfer:boolean};
type Draft={name:string;bio:string;banner:string;avatar:string;links:PublicLink[];assignedAdmin:string;adminCanTransfer:boolean;transferEmail:string};

export const profileWritePath=(profile:Pick<Target,"institutional"|"username">)=>profilePath(profile.institutional?profile.username:"me");

/** The strict personal PATCH contract excludes institutional controls and images uploaded separately. */
export function profileDraftUpdate(target:Target,draft:Draft){
 const links=draft.links.map(({label,url})=>({label:label.trim(),url:url.trim()})).filter(({label,url})=>label||url);
 for(const [i,link] of links.entries()){
  if(!link.label||!link.url)throw Error("Complete o nome e a URL do link "+(i+1)+", ou remova o link.");
  if(!link.url.startsWith("https://")||link.url.length>2048)throw Error("Use um endereço HTTPS válido no link "+(i+1)+".");
  try{new URL(link.url);}catch{throw Error("Use um endereço HTTPS válido no link "+(i+1)+".");}
 }
 return {
  path:profileWritePath(target),
  body:{
   display_name:draft.name.trim(),bio:draft.bio,banner_url:draft.banner.trim()||null,links,
   ...(target.institutional?{
    avatar_url:draft.avatar.trim()||null,
    ...(target.can_assign_admin?{
      assigned_admin_id:draft.assignedAdmin||null,assigned_admin_can_transfer:draft.adminCanTransfer&&!!draft.assignedAdmin,
    }:{}),
    ...(target.can_transfer&&draft.transferEmail.trim()?{transfer_email:draft.transferEmail.trim()}:{}),
   }:{}),
  },
 };
}
