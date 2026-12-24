import { NextRequest } from "next/server";
import { engineValidate } from "@/lib/server/engine-api";
export async function POST(request: NextRequest) { return engineValidate(request, "3d"); }
