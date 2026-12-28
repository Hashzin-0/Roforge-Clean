import {revalidatePath,revalidateTag} from "next/cache";
import {HYPE_KINDS,isHypeKind} from "@/lib/catalog-hype";
import {communityShelvesTag,communityThemePagesTag,communityThemePageTag,pluginShelfTag,publicHypeTag} from "@/lib/catalog-public-scopes";
import {catalogThemeForId} from "@/lib/catalog-themes";

const validSlug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const validId=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

/** Invalidate immutable Vault pages only after a successful availability update. */
export function invalidateVaultAvailability(slug:string):void{
 if(!validSlug.test(slug))return;
 revalidateTag("catalogo");
 invalidatePublicHype("vault");
 revalidatePath("/catalogo");
 revalidatePath("/catalogo/vault/"+slug);
 revalidatePath("/catalogo/vault/[slug]/arquivo/[...path]","page");
}

/** A public change affects one kind and at most two paged theme families. */
export function invalidateCommunityCatalog(scope?:{kind:string;id?:string;themes?:readonly (string|null)[]}):void{
 if(scope&&!isHypeKind(scope.kind))return;
 const kinds=scope?[scope.kind as typeof HYPE_KINDS[number]]:HYPE_KINDS;
 for(const kind of kinds){
  revalidateTag(communityShelvesTag(kind));
  if(kind==="plugin")revalidateTag(pluginShelfTag);
  if(scope?.themes?.length){
   for(const theme of new Set(scope.themes.map(t=>t??"other"))){
    if(catalogThemeForId(kind,theme))revalidateTag(communityThemePageTag(kind,theme));
   }
  }else revalidateTag(communityThemePagesTag(kind));
  invalidatePublicHype(kind);
 }
 // The client already requests fresh details (including audit/permissions).
 // Refresh only the known public shell, not every dynamic detail route.
 if(scope?.id&&validId.test(scope.id)){
  revalidatePath("/catalogo/comunidade/"+scope.id);
  if(["agent","mcp","plugin"].includes(scope.kind))revalidatePath("/catalogo/"+scope.kind+"/"+scope.id);
 }
}

/** The client reads current public identity and private controls without response caching. */
export function invalidatePublicProfile(username:string):void{
 if(username.length>80||!validSlug.test(username))return;
 revalidatePath("/perfil/"+username);
}

export function invalidatePublicHype(kind?:string):void{
 if(kind===undefined){for(const entry of HYPE_KINDS)revalidateTag(publicHypeTag(entry));}
 else if(isHypeKind(kind))revalidateTag(publicHypeTag(kind));
}
