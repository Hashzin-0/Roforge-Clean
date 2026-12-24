import { NextRequest } from "next/server";
import { vaultList } from "@/lib/server/catalog-domain-api";
export async function GET(request: NextRequest) { return vaultList(request); }
