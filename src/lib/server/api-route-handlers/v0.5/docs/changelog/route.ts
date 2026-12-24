import { NextRequest } from "next/server";
import { docsMarkdown } from "@/lib/server/documentation-api";
export async function GET(request: NextRequest) { return docsMarkdown(request, "changelog"); }
