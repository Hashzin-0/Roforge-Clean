import { NextRequest } from "next/server";
import { engineImport } from "@/lib/server/engine-api";
export async function POST(request: NextRequest) { return engineImport(request, "3d"); }
