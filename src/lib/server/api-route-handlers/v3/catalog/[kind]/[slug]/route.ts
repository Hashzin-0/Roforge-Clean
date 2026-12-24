import { NextRequest } from "next/server";
import { catalogDetail } from "@/lib/server/catalog-domain-api";
export async function GET(request: NextRequest, { params }: { params: Promise<{kind: string; slug: string}> }) { const {kind, slug} = await params; return catalogDetail(request, kind, slug); }
