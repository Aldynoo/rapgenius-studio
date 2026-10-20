import { NextResponse } from "next/server";
import { analyzeDemo, analyzeYouTubeUrl } from "@/lib/analyze";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      url?: string;
      lyrics?: string;
      artist?: string;
      title?: string;
      demo?: boolean;
    };

    if (body.demo) {
      return NextResponse.json(analyzeDemo());
    }

    if (!body.url?.trim()) {
      return NextResponse.json(
        { error: "YouTube URL is required." },
        { status: 400 },
      );
    }

    const result = await analyzeYouTubeUrl(
      body.url,
      body.lyrics,
      body.artist,
      body.title,
    );
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analyze failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
