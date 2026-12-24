import { NextRequest } from "next/server";
import { assetCategoryList } from "@/lib/server/catalog-domain-api";
export function GET(request: NextRequest) { return assetCategoryList(request); }
