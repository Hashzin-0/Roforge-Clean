import { NextRequest } from "next/server";
import { assetDetail } from "@/lib/server/catalog-domain-api";
export async function GET(request: NextRequest, { params }: { params: Promise<{slug: string}> }) { return assetDetail(request, (await params).slug); }
