import {beforeEach,describe,expect,it,vi} from "vitest";
import {revalidatePath,revalidateTag} from "next/cache";
import {invalidateCommunityCatalog,invalidatePublicProfile,invalidateVaultAvailability} from "./catalog-cache-invalidation";
vi.mock("next/cache",()=>({revalidatePath:vi.fn(),revalidateTag:vi.fn()}));
describe("event-driven catalog invalidation",()=>{
 beforeEach(()=>vi.clearAllMocks());
 it("invalidates Vault manifest, list, detail and all document pages after release",()=>{
  invalidateVaultAvailability("vanta-v2-5");
  expect(revalidateTag).toHaveBeenCalledWith("catalogo");
  expect(revalidatePath).toHaveBeenCalledWith("/catalogo");
  expect(revalidatePath).toHaveBeenCalledWith("/catalogo/vault/vanta-v2-5");
  expect(revalidatePath).toHaveBeenCalledWith("/catalogo/vault/[slug]/arquivo/[...path]","page");
 });
 it("does not invalidate unrelated paths from invalid slugs",()=>{
  invalidateVaultAvailability("../api");
  expect(revalidatePath).not.toHaveBeenCalled();
  expect(revalidateTag).not.toHaveBeenCalled();
 });
 it("targets community and profile without purging versioned Vault manifests",()=>{
  invalidateCommunityCatalog();
  invalidatePublicProfile("roforge");
  expect(revalidatePath).toHaveBeenCalledWith("/catalogo/comunidade");
  expect(revalidatePath).toHaveBeenCalledWith("/perfil/roforge");
  for(const kind of ["agent","mcp","plugin"])expect(revalidatePath).toHaveBeenCalledWith("/catalogo/"+kind+"/[slug]","page");
  expect(revalidateTag).not.toHaveBeenCalledWith("catalogo");
  expect(revalidateTag).toHaveBeenCalledWith("catalog-public-hype");
 });
});
