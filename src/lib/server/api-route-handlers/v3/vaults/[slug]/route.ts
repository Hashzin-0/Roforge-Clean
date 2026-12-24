import { NextRequest } from "next/server";
import { vaultDetail } from "@/lib/server/catalog-domain-api";
export async function GET(request: NextRequest, { params }: { params: Promise<{slug: string}> }) { return vaultDetail(request, (await params).slug); }
