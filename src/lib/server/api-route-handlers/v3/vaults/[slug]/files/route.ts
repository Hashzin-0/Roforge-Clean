import { NextRequest } from "next/server";
import { vaultFiles } from "@/lib/server/catalog-domain-api";
export async function GET(request: NextRequest, { params }: { params: Promise<{slug: string}> }) { return vaultFiles(request, (await params).slug); }
