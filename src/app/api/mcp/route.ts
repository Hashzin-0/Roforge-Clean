import { NextRequest } from "next/server";
import { handleMcpPost, handleMcpUnsupported } from "@/lib/server/mcp-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

// Stateless Streamable HTTP: sem sessões em memória, Redis ou conexões SSE persistentes.
export async function POST(request: NextRequest) { return handleMcpPost(request); }
export async function GET(request: NextRequest) { return handleMcpUnsupported(request); }
export async function DELETE(request: NextRequest) { return handleMcpUnsupported(request); }
