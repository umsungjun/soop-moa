"use client";

import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { LiveIndex, LiveStatus } from "@/lib/soop/types";

// 목록을 모으는 사이 페이지 경계에서 한 번 빠질 수 있어, 서로 다른 스냅샷에서 연달아 없을 때만 목록에 없다고 본다
const MISSES_TO_OFFLINE = 2;
const POLL_MS = 60_000;

export interface PanelLiveState {
  /** 목록에 있으면 지금 방송, 빠졌으면 마지막으로 본 방송 */
  status?: LiveStatus;
  offline: boolean;
}

interface Seen {
  at: number;
  misses: number;
  status?: LiveStatus;
}

const fetchLiveStatus = async (
  key: string,
  signal: AbortSignal,
): Promise<LiveIndex> => {
  const res = await fetch(`/api/soop/live-status?ids=${key}`, {
    signal,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`live-status ${res.status}`);
  return res.json();
};

// 이번 스냅샷을 아직 반영하지 않은 id만 갱신한다. 바뀐 게 없으면 같은 객체를 돌려줘 렌더 중 setState가 반복되지 않게 한다
const advance = (
  seen: Record<string, Seen>,
  ids: string[],
  data: LiveIndex,
): Record<string, Seen> => {
  if (ids.every((id) => (seen[id]?.at ?? 0) >= data.updatedAt)) return seen;
  const next: Record<string, Seen> = {};
  for (const id of ids) {
    const prev = seen[id];
    const status = data.live[id];
    if (prev && prev.at >= data.updatedAt) next[id] = prev;
    else if (status) next[id] = { at: data.updatedAt, misses: 0, status };
    else
      next[id] = {
        at: data.updatedAt,
        misses: (prev?.misses ?? 0) + 1,
        status: prev?.status,
      };
  }
  return next;
};

/** 패널 BJ들의 방송 정보와 목록 이탈 여부. 키는 소문자 bjId. */
export const usePanelLiveStatus = (
  bjIds: (string | null)[],
): Record<string, PanelLiveState> => {
  const ids = [
    ...new Set(bjIds.flatMap((id) => (id ? [id.toLowerCase()] : []))),
  ].sort();
  const key = ids.join(",");

  const { data, isPlaceholderData } = useQuery({
    queryKey: ["live-status", key],
    queryFn: ({ signal }) => fetchLiveStatus(key, signal),
    enabled: key !== "",
    staleTime: POLL_MS,
    refetchInterval: POLL_MS,
    refetchOnWindowFocus: true,
    // 칸을 바꿔도 새 응답이 올 때까지 남은 칸의 정보를 유지한다
    placeholderData: keepPreviousData,
  });

  const [seen, setSeen] = useState<Record<string, Seen>>({});
  // 이전 키의 응답(placeholder)으로 세면 새로 넣은 칸이 곧바로 이탈로 잡힌다
  if (data && !isPlaceholderData) {
    const next = advance(seen, ids, data);
    if (next !== seen) setSeen(next);
  }

  // 결과를 고정해 두면 패널을 그리는 콜백이 1분 폴링 사이의 다른 렌더에 다시 만들어지지 않는다
  return useMemo(() => {
    const result: Record<string, PanelLiveState> = {};
    for (const id of key ? key.split(",") : []) {
      const live = data?.live[id];
      const entry = seen[id];
      result[id] = {
        status: live ?? entry?.status,
        offline: !live && (entry?.misses ?? 0) >= MISSES_TO_OFFLINE,
      };
    }
    return result;
  }, [key, data, seen]);
};
