import "server-only";
import { unstable_cache } from "next/cache";
import { getAllBroadcasts } from "./client";
import type { LiveIndex, LiveStatus } from "./types";

/**
 * 방송 중인 BJ 전체를 bjId로 찾는 색인. 한 번 모으는 데 SOOP 호출이 30번 넘게 들어 2분에 한 번만 만든다.
 * 결과는 0.4MB 안팎(2026-12, 1,800건)으로 Data Cache 항목 한도 2MB 안이다.
 */
export const getLiveIndex = unstable_cache(
  async (): Promise<LiveIndex> => {
    const live: Record<string, LiveStatus> = {};
    for (const b of await getAllBroadcasts()) {
      // 모으는 사이 순서가 밀려 같은 방송이 두 번 나올 수 있다
      live[b.bjId.toLowerCase()] ??= {
        bjId: b.bjId,
        bjNick: b.bjNick,
        broadNo: b.broadNo,
        title: b.title,
        categoryNo: b.categoryNo,
        viewerCount: b.viewerCount,
        startedAt: b.startedAt,
      };
    }
    return { updatedAt: Date.now(), live };
  },
  ["soop-live-index"],
  { revalidate: 120 },
);
