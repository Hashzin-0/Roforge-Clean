import { NextRequest } from "next/server";
import { docsExamples } from "@/lib/server/documentation-api";
export function GET(request: NextRequest) { return docsExamples(request); }
