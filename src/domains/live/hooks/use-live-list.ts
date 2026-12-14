"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import type { LiveBroadcast, SortType } from "@/domains/live/types";
import { fetchBroadListPage } from "@/utils/broad-list";

interface UseLiveListParams {
  category?: string;
  order?: SortType;
  /** 즐겨찾기 화면처럼 목록을 안 그릴 때 30초 갱신까지 멈춘다 */
  enabled?: boolean;
}

export function useLiveList({
  category,
  order = "view_cnt",
  enabled = true,
}: UseLiveListParams = {}) {
  const query = useInfiniteQuery({
    queryKey: ["live-list", category ?? null, order],
    initialPageParam: 1,
    enabled,
    // 쿼리가 취소되면(카테고리·정렬 변경 등) 진행 중인 네트워크 요청도 함께 중단한다.
    queryFn: ({ pageParam, signal }) =>
      fetchBroadListPage({ category, order, page: pageParam }, signal),
    // SOOP 페이지 크기가 가변이라 "빈 페이지 = 끝"이 가장 안전한 종료 조건.
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === 0 ? undefined : allPages.length + 1,
    // 무한 쿼리의 refetch는 불러온 모든 페이지를 다시 요청한다. 검색 자동 로드나 스크롤로 페이지를 쌓은 뒤에도 30초마다 페이지 수만큼 요청이 한꺼번에 나가지 않도록, 첫 페이지만 있을 때(대부분의 탐색 상황)에만 주기 갱신과 탭 복귀 갱신을 한다.
    refetchInterval: (q) =>
      (q.state.data?.pages.length ?? 1) <= 1 ? 30_000 : false,
    refetchOnWindowFocus: (q) => (q.state.data?.pages.length ?? 1) <= 1,
  });

  // 페이지를 평탄화하면서 bjId-broadNo 기준으로 중복 제거(SOOP 페이지 간 중복 가능).
  const seen = new Set<string>();
  const broadcasts: LiveBroadcast[] = [];
  for (const page of query.data?.pages ?? []) {
    for (const b of page) {
      const key = `${b.bjId}-${b.broadNo}`;
      if (!seen.has(key)) {
        seen.add(key);
        broadcasts.push(b);
      }
    }
  }

  return {
    broadcasts,
    isLoading: query.isLoading,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: query.hasNextPage,
    fetchNextPage: query.fetchNextPage,
    error: query.error,
  };
}
