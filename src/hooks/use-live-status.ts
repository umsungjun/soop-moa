"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { LiveStatusResponse } from "@/lib/soop/types";

const POLL_MS = 60_000;

interface UseLiveStatusOptions {
  enabled?: boolean;
  /** 탭이 뒤에 있어도 묻는다. 방송 시작 알림처럼 안 보일 때 쓸모 있는 곳만 켠다. */
  inBackground?: boolean;
}

/** 같은 BJ 묶음은 순서와 대소문자가 달라도 같은 키·같은 CDN 주소가 되도록 정렬한 소문자 목록. */
export const toLiveStatusKey = (bjIds: (string | null | undefined)[]) =>
  [...new Set(bjIds.flatMap((id) => (id ? [id.toLowerCase()] : [])))]
    .sort()
    .join(",");

const fetchLiveStatus = async (
  key: string,
  signal: AbortSignal,
): Promise<LiveStatusResponse> => {
  const res = await fetch(`/api/soop/live-status?ids=${key}`, {
    signal,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`live-status ${res.status}`);
  return res.json();
};

/** 서버 색인(2분 캐시)에서 BJ들의 방송 상태를 1분마다 묻는다. 결과 키는 소문자 bjId. */
export const useLiveStatus = (
  key: string,
  { enabled = true, inBackground = false }: UseLiveStatusOptions = {},
) =>
  useQuery({
    queryKey: ["live-status", key],
    queryFn: ({ signal }) => fetchLiveStatus(key, signal),
    enabled: enabled && key !== "",
    staleTime: POLL_MS,
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: inBackground,
    refetchOnWindowFocus: true,
    // 묶음이 바뀌어도 새 응답이 올 때까지 겹치는 BJ의 정보를 유지한다
    placeholderData: keepPreviousData,
  });
