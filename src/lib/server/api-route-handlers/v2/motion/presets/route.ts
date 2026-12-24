import { NextRequest } from "next/server";
import { engineDiscovery } from "@/lib/server/engine-api";
export function GET(request: NextRequest) { return engineDiscovery(request, "2d", "motion/presets"); }
