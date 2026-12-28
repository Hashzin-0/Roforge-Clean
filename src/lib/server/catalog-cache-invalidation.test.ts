import {beforeEach,describe,expect,it,vi} from "vitest";
import {revalidatePath,revalidateTag} from "next/cache";
import {invalidateCommunityCatalog,invalidatePublicHype,invalidatePublicProfile,invalidateVaultAvailability} from "./catalog-cache-invalidation";
vi.mock("next/cache",()=>({revalidatePath:vi.fn(),revalidateTag:vi.fn()}));
describe("event-driven catalog invalidation",()=>{
 beforeEach(()=>vi.clearAllMocks());
 it("keeps Vault release behavior and invalidates only the vault Hype bucket",()=>{
  invalidateVaultAvailability("vanta-v2-5");
  expect(revalidateTag).toHaveBeenCalledWith("catalogo");
  expect(revalidateTag).toHaveBeenCalledWith("catalogo:hype:vault");
  expect(revalidateTag).not.toHaveBeenCalledWith("catalogo:hype:skill");
  expect(revalidatePath).toHaveBeenCalledWith("/catalogo/vault/vanta-v2-5");
  expect(revalidatePath).toHaveBeenCalledWith("/catalogo/vault/[slug]/arquivo/[...path]","page");
 });
 it("does not invalidate unrelated paths from invalid slugs or scopes",()=>{
  invalidateVaultAvailability("../api");
  invalidateCommunityCatalog({kind:"asset/other"});
  invalidatePublicHype("path/invalid");
  expect(revalidatePath).not.toHaveBeenCalled();
  expect(revalidateTag).not.toHaveBeenCalled();
 });
 it("updates just the resource, its affected theme pages and its Hype list",()=>{
  const id="57a6d097-5000-4000-9000-000000000042";
  invalidateCommunityCatalog({kind:"plugin",id,themes:["other","other"]});
  expect(vi.mocked(revalidatePath).mock.calls).toEqual([["/catalogo/comunidade/"+id],["/catalogo/plugin/"+id]]);
  expect(vi.mocked(revalidateTag).mock.calls.map(([tag])=>tag)).toEqual([
   "catalogo:community-shelves:plugin","catalogo:plugins","catalogo:community-theme-pages:plugin:other","catalogo:hype:plugin",
  ]);
  expect(revalidateTag).not.toHaveBeenCalledWith("catalogo");
 });
 it("does not refetch category pages or paths for a Hype vote",()=>{
  invalidatePublicHype("skill");
  expect(vi.mocked(revalidateTag).mock.calls).toEqual([["catalogo:hype:skill"]]);
  expect(revalidatePath).not.toHaveBeenCalled();
 });
 it("keeps profile invalidation scoped to its own shell",()=>{
  invalidatePublicProfile("roforge");
  expect(vi.mocked(revalidatePath).mock.calls).toEqual([["/perfil/roforge"]]);
 });
});
