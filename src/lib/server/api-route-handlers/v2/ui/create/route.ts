import { NextRequest } from "next/server";
import { engineCreate } from "@/lib/server/engine-api";
export async function POST(request: NextRequest) { return engineCreate(request, "2d"); }
