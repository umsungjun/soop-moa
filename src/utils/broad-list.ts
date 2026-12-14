import type { LiveBroadcast } from "@/lib/soop/types";

interface BroadListQuery {
  category?: string;
  order: "view_cnt" | "broad_start";
  page: number;
}

/** /api/soop/broad/list 한 페이지. 라우트가 실패하면 빈 목록이 온다. */
export const fetchBroadListPage = async (
  { category, order, page }: BroadListQuery,
  signal?: AbortSignal,
): Promise<LiveBroadcast[]> => {
  const query = new URLSearchParams({ order_type: order, page: String(page) });
  if (category) query.set("category", category);
  // TanStack Query가 캐시 계층이므로 브라우저 HTTP 캐시는 쓰지 않는다. 라우트의 stale-while-revalidate 헤더를 브라우저가 적용하면(로컬 dev) 캐시 응답과 백그라운드 재검증 요청이 쌍으로 생겨 네트워크 탭에 요청이 2배로 보인다. 운영은 Vercel이 브라우저용 헤더를 max-age=0으로 바꿔 보내 원래 영향이 없다.
  const res = await fetch(`/api/soop/broad/list?${query.toString()}`, {
    signal,
    cache: "no-store",
  });
  const json: { list?: LiveBroadcast[] } = await res.json();
  return json.list ?? [];
};
