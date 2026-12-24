import { NextRequest } from "next/server";
import { engineExport } from "@/lib/server/engine-api";
export async function POST(request: NextRequest) { return engineExport(request, "3d"); }
