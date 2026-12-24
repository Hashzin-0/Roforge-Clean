import {describe,expect,it} from "vitest";
import type {SupabaseClient} from "@supabase/supabase-js";
import {getJailbreakIndex} from "@/lib/jailbreaks";
import {DependencyTarget,ResourceKey,resolveResource} from "@/lib/community/resource-keys";

describe("jailbreak ResourceKeys",()=>{
 it("resolves registered research in interactions and related-resource lookups",async()=>{
  const entry=getJailbreakIndex()[0];
  const key="catalog:jailbreak:"+entry.slug;
  expect(ResourceKey.safeParse(key).success).toBe(true);
  expect(DependencyTarget.safeParse(key).success).toBe(true);
  await expect(resolveResource({} as SupabaseClient,key)).resolves.toMatchObject({
   key,kind:"jailbreak",author:entry.author,url:"/catalogo/jailbreak/"+entry.slug
  });
 });
});
