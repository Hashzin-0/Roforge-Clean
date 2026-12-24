import { NextResponse } from "next/server";
export function GET() { return NextResponse.json({ data: {
  product: "Roforge", namespace: "v0", domain: "system", apiStatus: "operational",
  namespaces: ["v0", "v0.5", "v1", "v2", "v2.2", "v2.5", "v2.7", "v3", "v3.5"],
  documentation: "/api/v0.5/docs", public: true
} }, { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } }); }
