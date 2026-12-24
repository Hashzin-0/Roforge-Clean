import { NextRequest } from "next/server";
import { assetList } from "@/lib/server/catalog-domain-api";
export async function GET(request: NextRequest) { return assetList(request); }
