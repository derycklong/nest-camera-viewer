import { NextResponse } from "next/server";
import { ensurePreview, previewExists, readPreview } from "@/lib/preview";
import { getClips } from "@/lib/videos";
import { enqueueClips } from "@/lib/previewQueue";
import path from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function notFound(): Response {
  return new NextResponse("not found", { status: 404 });
}

export async function GET(
  req: Request,
  { params }: { params: { path: string[] } },
) {
  const rel = (params.path ?? []).join("/");
  if (!rel || rel.includes("..")) return notFound();
  const clips = await getClips();
  const clip = clips.find((c) => c.relPath === rel);
  if (!clip) return notFound();

  const reduceMotion =
    req.headers
      .get("sec-ch-prefers-reduced-motion")
      ?.toLowerCase()
      .includes("reduce") ?? false;

  if (reduceMotion) {
    return new NextResponse("reduced motion", { status: 404 });
  }

  const exists = await previewExists(clip);
  if (!exists) {
    enqueueClips([clip]);
    try {
      await ensurePreview(clip);
    } catch (err) {
      console.error("[preview] generation failed:", err);
      return new NextResponse("preview error", { status: 500 });
    }
  }

  try {
    const buf = await readPreview(clip);
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": "image/gif",
        "Content-Length": String(buf.length),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return notFound();
  }
}
