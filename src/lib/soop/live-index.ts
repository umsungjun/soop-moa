import "server-only";
import { unstable_cache } from "next/cache";
import { getAllBroadcasts } from "./client";
import type { LiveBroadcast, LiveIndex, LiveStatus } from "./types";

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
        adult: b.adult,
        locked: b.locked,
      };
    }
    return { updatedAt: Date.now(), live };
  },
  // 캐시가 배포를 넘어 남을 수 있어 담는 모양을 바꾸면 키 이름도 바꾼다
  ["soop-live-index"],
  { revalidate: 120 },
);

// 2026-12-14 방송 1,844건 전부 이 규칙과 같았다. 프로필 주소는 lib/soop/profile.ts 가 거꾸로 읽는 경로이기도 하다
export const withImages = (s: LiveStatus): LiveBroadcast => ({
  ...s,
  thumbnail: `https://liveimg.sooplive.com/m/${s.broadNo}`,
  profileImage: `https://profile.img.sooplive.com/LOGO/${s.bjId.slice(0, 2)}/${s.bjId}/${s.bjId}.jpg`,
});

/** 지금 방송 중인지. 색인이 최대 2분 늦고, 실패하면 부가 정보라 false로 둔다. */
export const isBjLive = async (bjId: string): Promise<boolean> => {
  try {
    return Boolean((await getLiveIndex()).live[bjId.toLowerCase()]);
  } catch {
    return false;
  }
};
