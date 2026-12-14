import { NextResponse, type NextRequest } from "next/server";
import { isValidBjId } from "@/domains/multiview/utils/validate-bj-id";
import { SoopApiError } from "@/lib/soop/errors";
import { getLiveIndex } from "@/lib/soop/live-index";
import type { LiveIndex } from "@/lib/soop/types";

const MAX_IDS = 50;

/** GET /api/soop/live-status?ids=a,b → 그중 방송 중인 BJ만 담은 LiveIndex. 목록에 없으면 키가 빠진다. */
export async function GET(request: NextRequest) {
  const ids = [
    ...new Set(
      (request.nextUrl.searchParams.get("ids") ?? "")
        .split(",")
        .filter(isValidBjId)
        .map((id) => id.toLowerCase()),
    ),
  ].slice(0, MAX_IDS);
  if (ids.length === 0) {
    return NextResponse.json({ error: "ids is required" }, { status: 400 });
  }

  try {
    const index = await getLiveIndex();
    const live: LiveIndex["live"] = {};
    for (const id of ids) {
      if (index.live[id]) live[id] = index.live[id];
    }
    return NextResponse.json(
      { updatedAt: index.updatedAt, live } satisfies LiveIndex,
      {
        headers: {
          "Cache-Control": "s-maxage=60, stale-while-revalidate=60",
        },
      },
    );
  } catch (err) {
    const status = err instanceof SoopApiError ? err.status || 502 : 500;
    return NextResponse.json(
      { error: "Failed to fetch live status" },
      { status },
    );
  }
}
