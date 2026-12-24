import { NextRequest } from "next/server";
import { assetDownload } from "@/lib/server/catalog-domain-api";
export async function GET(request: NextRequest, { params }: { params: Promise<{slug: string}> }) { return assetDownload(request, (await params).slug); }
