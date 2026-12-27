import {revalidatePath,revalidateTag} from "next/cache";

/** Invalidate immutable Vault pages only after a successful availability update. */
export function invalidateVaultAvailability(slug:string):void{
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))return;
 revalidateTag("catalogo");
 invalidatePublicHype();
 revalidatePath("/catalogo");
 revalidatePath("/catalogo/vault/"+slug);
 revalidatePath("/catalogo/vault/[slug]/arquivo/[...path]","page");
}

/** Community data is client-fetched without storage in the public Full Route Cache. */
export function invalidateCommunityCatalog():void{
 revalidateTag("catalogo-community-theme-shelves");
 invalidatePublicHype();
 revalidatePath("/catalogo");
 revalidatePath("/catalogo/comunidade");
 revalidatePath("/catalogo/comunidade/[id]","page");
 for(const kind of ["agent","mcp","plugin"]){
  revalidatePath("/catalogo/"+kind+"/[slug]","page");
 }
}

/** Profile details are client-fetched with no-store; refresh their route shell too. */
export function invalidatePublicProfile(username:string):void{
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(username))return;
 revalidatePath("/perfil/"+username);
}

export function invalidatePublicHype():void{
 revalidateTag("catalog-public-hype");
}
