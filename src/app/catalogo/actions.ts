"use server";
import {z} from "zod";
import {catalogShelfKinds} from "@/lib/catalog-shelf-pagination";
import {getCatalogShelfPage} from "@/lib/catalog-shelves";

const requestSchema = z.object({kind:z.enum(catalogShelfKinds),offset:z.number().int().min(0).max(10_000_000)}).strict();
export async function loadCatalogShelfPage(input:unknown) {
  const {kind,offset} = requestSchema.parse(input);
  return getCatalogShelfPage(kind,offset);
}
