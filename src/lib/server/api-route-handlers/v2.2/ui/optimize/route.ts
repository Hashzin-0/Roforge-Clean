import { NextRequest } from "next/server";
import { engineInspect } from "@/lib/server/engine-api";
export async function POST(request: NextRequest) { return engineInspect(request, "3d", "optimize"); }
