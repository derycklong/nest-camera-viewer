import { getStatus } from "@/lib/previewQueue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(getStatus(), {
    headers: { "Cache-Control": "no-store" },
  });
}
