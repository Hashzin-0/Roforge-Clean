import { NextRequest } from "next/server";
import { engineConvert } from "@/lib/server/engine-api";
export async function POST(request: NextRequest) { return engineConvert(request, "2d"); }
