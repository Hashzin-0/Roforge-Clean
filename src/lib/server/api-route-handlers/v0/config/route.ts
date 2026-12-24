import { NextResponse } from "next/server";
export function GET() { return NextResponse.json({ data: {
  schemaVersion: "1.0", projectType: "stateless-editor", publicApi: true,
  capabilities: { engine2d: "/api/v2", engine3d: "/api/v2.2", gameEditor: "/api/v2.5", generation3d: "/api/v2.7",
    catalog: "/api/v3", assets: "/api/v3.5", documentation: "/api/v0.5/docs" }
} }, { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } }); }
