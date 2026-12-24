import { NextRequest } from "next/server";
import { docsSchema } from "@/lib/server/documentation-api";
export function GET(request: NextRequest) { return docsSchema(request); }
