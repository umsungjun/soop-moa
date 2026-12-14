import { NextResponse, type NextRequest } from "next/server";
import { isValidBjId } from "@/domains/multiview/utils/validate-bj-id";
import { LIVE_STATUS_MAX_IDS } from "@/lib/soop/endpoints";
import { SoopApiError } from "@/lib/soop/errors";
import { getLiveIndex, withImages } from "@/lib/soop/live-index";
import type { LiveStatusResponse } from "@/lib/soop/types";

/** GET /api/soop/live-status?ids=a,b → 그중 방송 중인 BJ만. 목록에 없으면 키가 빠진다. */
export async function GET(request: NextRequest) {
  const ids = [
    ...new Set(
      (request.nextUrl.searchParams.get("ids") ?? "")
        .split(",")
        .filter(isValidBjId)
        .map((id) => id.toLowerCase()),
    ),
  ].slice(0, LIVE_STATUS_MAX_IDS);
  if (ids.length === 0) {
    return NextResponse.json({ error: "ids is required" }, { status: 400 });
  }

  try {
    const index = await getLiveIndex();
    const live: LiveStatusResponse["live"] = {};
    for (const id of ids) {
      if (index.live[id]) live[id] = withImages(index.live[id]);
    }
    return NextResponse.json(
      { updatedAt: index.updatedAt, live } satisfies LiveStatusResponse,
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
