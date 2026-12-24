import { NextResponse } from "next/server";
export function GET() { return NextResponse.json({ status: "ok", service: "roforge-api", domain: "core" },
  { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } }); }
