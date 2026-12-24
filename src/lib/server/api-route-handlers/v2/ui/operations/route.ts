import { NextRequest } from "next/server";
import { engineOperations } from "@/lib/server/engine-api";
export async function POST(request: NextRequest) { return engineOperations(request, "2d"); }
