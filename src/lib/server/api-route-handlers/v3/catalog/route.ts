import { NextRequest } from "next/server";
import { catalogList } from "@/lib/server/catalog-domain-api";
export async function GET(request: NextRequest) { return catalogList(request); }
