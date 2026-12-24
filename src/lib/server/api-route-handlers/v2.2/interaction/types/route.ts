import { NextRequest } from "next/server";
import { engineDiscovery } from "@/lib/server/engine-api";
export function GET(request: NextRequest) { return engineDiscovery(request, "3d", "interaction/types"); }
