import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_FILES: Record<string, string> = {
  "vision_wasm_internal.js": "application/javascript; charset=utf-8",
  "vision_wasm_internal.wasm": "application/wasm",
  "vision_wasm_module_internal.js": "application/javascript; charset=utf-8",
  "vision_wasm_module_internal.wasm": "application/wasm",
};

const WASM_DIR = path.join(process.cwd(), "node_modules", "@mediapipe", "tasks-vision", "wasm");

export async function GET(
  _request: Request,
  context: { params: Promise<{ file: string }> },
) {
  const { file } = await context.params;
  const contentType = ALLOWED_FILES[file];
  if (!contentType) {
    return NextResponse.json({ error: "File non trovato." }, { status: 404 });
  }

  try {
    const data = await readFile(path.join(WASM_DIR, file));
    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "Impossibile leggere il file WASM." }, { status: 404 });
  }
}
