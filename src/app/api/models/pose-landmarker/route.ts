import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL_PATH = path.join(process.cwd(), "models", "pose_landmarker_full.task");

export async function GET() {
  try {
    const [data, info] = await Promise.all([readFile(MODEL_PATH), stat(MODEL_PATH)]);
    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Length": String(info.size),
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Modello non trovato." }, { status: 404 });
  }
}
