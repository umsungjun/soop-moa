import "server-only";
import { getServerEnv, publicConfig } from "@/lib/env";
import { SOOP_API_BASE, SOOP_ENDPOINTS } from "./endpoints";
import { SoopApiError } from "./errors";
import type {
  Category,
  LiveBroadcast,
  SoopBroadcast,
  SoopCategory,
  SoopMyLiveStatus,
  SoopStationInfo,
  SoopTokenResponse,
} from "./types";

const DEFAULT_TIMEOUT_MS = 8_000;

async function soopFetch(
  endpoint: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<Response> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, ...rest } = init;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${SOOP_API_BASE}${endpoint}`, {
      ...rest,
      signal: controller.signal,
      headers: {
        Accept: "*/*",
        ...rest.headers,
      },
    });
  } catch (err) {
    throw new SoopApiError({
      message: err instanceof Error ? err.message : "Network error",
      status: 0,
      endpoint,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function parseJson<T>(res: Response, endpoint: string): Promise<T> {
  const text = await res.text();
  if (!res.ok) {
    throw new SoopApiError({
      message: `SOOP API ${res.status}: ${text.slice(0, 200)}`,
      status: res.status,
      endpoint,
    });
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new SoopApiError({
      message: `Failed to parse SOOP response: ${text.slice(0, 200)}`,
      status: res.status,
      endpoint,
    });
  }
}

// ── OAuth ────────────────────────────────────────────────────────────

export async function requestAccessToken(
  code: string,
): Promise<SoopTokenResponse> {
  const { SOOP_CLIENT_SECRET } = getServerEnv();
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: publicConfig.NEXT_PUBLIC_SOOP_CLIENT_ID,
    client_secret: SOOP_CLIENT_SECRET,
    redirect_uri: publicConfig.NEXT_PUBLIC_SOOP_REDIRECT_URI,
    code,
  });
  const res = await soopFetch(SOOP_ENDPOINTS.authToken, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  return parseJson<SoopTokenResponse>(res, SOOP_ENDPOINTS.authToken);
}

export async function refreshAccessToken(
  refreshToken: string,
): Promise<SoopTokenResponse> {
  const { SOOP_CLIENT_SECRET } = getServerEnv();
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: publicConfig.NEXT_PUBLIC_SOOP_CLIENT_ID,
    client_secret: SOOP_CLIENT_SECRET,
    redirect_uri: publicConfig.NEXT_PUBLIC_SOOP_REDIRECT_URI,
    refresh_token: refreshToken,
  });
  const res = await soopFetch(SOOP_ENDPOINTS.authToken, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  return parseJson<SoopTokenResponse>(res, SOOP_ENDPOINTS.authToken);
}

// ── Broadcast list ───────────────────────────────────────────────────

export interface BroadListParams {
  selectKey?: "cate" | "lang";
  selectValue?: string;
  orderType?: "view_cnt" | "broad_start";
  pageNo?: number;
}

function withHttps(url?: string): string | undefined {
  if (!url) return undefined;
  if (url.startsWith("//")) return `https:${url}`;
  return url;
}

function normalizeBroadcast(raw: SoopBroadcast): LiveBroadcast {
  const grade = Number(raw.broad_grade ?? 0);
  return {
    bjId: raw.user_id,
    bjNick: raw.user_nick,
    broadNo: raw.broad_no,
    title: raw.broad_title,
    categoryNo: raw.broad_cate_no,
    viewerCount: Number(raw.total_view_cnt ?? 0) || 0,
    thumbnail: withHttps(raw.broad_thumb),
    profileImage: withHttps(raw.profile_img),
    startedAt: raw.broad_start,
    adult: grade >= 19,
    locked: raw.is_password === "1",
  };
}

async function fetchBroadPage(
  params: BroadListParams,
): Promise<{ totalCount: number; list: LiveBroadcast[] }> {
  const query = new URLSearchParams({
    client_id: publicConfig.NEXT_PUBLIC_SOOP_CLIENT_ID,
    select_key: params.selectKey ?? "cate",
    order_type: params.orderType ?? "view_cnt",
    page_no: String(params.pageNo ?? 1),
  });
  if (params.selectValue) query.set("select_value", params.selectValue);

  const endpoint = `${SOOP_ENDPOINTS.broadList}?${query.toString()}`;
  const res = await soopFetch(endpoint);
  const json = await parseJson<{
    total_cnt?: number | string;
    broad?: SoopBroadcast[];
  }>(res, endpoint);
  return {
    totalCount: Number(json.total_cnt ?? 0) || 0,
    list: (json.broad ?? []).map(normalizeBroadcast),
  };
}

export async function getBroadList(
  params: BroadListParams = {},
): Promise<LiveBroadcast[]> {
  return (await fetchBroadPage(params)).list;
}

// 2026-12 기준 1,800개 안팎(31쪽). 목록이 비정상적으로 커져도 호출 수가 여기서 멈춘다
const MAX_BROAD_PAGES = 80;
const PAGE_CONCURRENCY = 6;

/** 지금 방송 중인 전체 목록. SOOP에 BJ id로 묻는 API가 없어 모든 페이지를 모은다. 한 페이지라도 실패하면 던진다. */
export async function getAllBroadcasts(): Promise<LiveBroadcast[]> {
  const first = await fetchBroadPage({ orderType: "broad_start" });
  const pageSize = first.list.length;
  if (pageSize === 0) return [];
  // 모으는 사이 새 방송이 앞에 끼면 끝에서 한 페이지가 더 생기므로 한 장 더 읽는다
  const lastPage = Math.min(
    Math.ceil(first.totalCount / pageSize) + 1,
    MAX_BROAD_PAGES,
  );
  const pageNos = Array.from({ length: lastPage - 1 }, (_, i) => i + 2);
  const pages: LiveBroadcast[][] = [first.list];
  for (let i = 0; i < pageNos.length; i += PAGE_CONCURRENCY) {
    const batch = await Promise.all(
      pageNos
        .slice(i, i + PAGE_CONCURRENCY)
        .map((pageNo) =>
          fetchBroadPage({ orderType: "broad_start", pageNo }).then(
            (p) => p.list,
          ),
        ),
    );
    pages.push(...batch);
  }
  return pages.flat();
}

export async function getCategoryList(): Promise<Category[]> {
  const query = new URLSearchParams({
    client_id: publicConfig.NEXT_PUBLIC_SOOP_CLIENT_ID,
  });
  const endpoint = `${SOOP_ENDPOINTS.broadCategoryList}?${query.toString()}`;
  const res = await soopFetch(endpoint);
  const json = await parseJson<{ broad_category?: SoopCategory[] }>(
    res,
    endpoint,
  );
  // Flatten to top-level categories for the filter chips.
  return (json.broad_category ?? []).map((c) => ({
    no: c.cate_no,
    name: c.cate_name,
  }));
}

// ── User station info (authenticated) ────────────────────────────────

export async function getStationInfo(
  accessToken: string,
): Promise<SoopStationInfo> {
  const body = new URLSearchParams({ access_token: accessToken });
  const res = await soopFetch(SOOP_ENDPOINTS.userStationInfo, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const json = await parseJson<{ data?: SoopStationInfo } | SoopStationInfo>(
    res,
    SOOP_ENDPOINTS.userStationInfo,
  );
  return "data" in json && json.data ? json.data : (json as SoopStationInfo);
}

/** 로그인한 본인의 방송 상태. stationinfo 에 아이디가 없어 SOOP 아이디도 여기서 받는다 */
export async function getMyLiveStatus(
  accessToken: string,
): Promise<SoopMyLiveStatus> {
  const body = new URLSearchParams({ access_token: accessToken });
  const res = await soopFetch(SOOP_ENDPOINTS.validateLiveStatus, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const json = await parseJson<{
    result?: number;
    msg?: string;
    data?: SoopMyLiveStatus | SoopMyLiveStatus[];
  }>(res, SOOP_ENDPOINTS.validateLiveStatus);
  // 문서는 data 를 배열이라 적고 예시는 객체다. 2026-12-19 운영에서 data.user_id 가 비어 실패했다
  const data = Array.isArray(json.data) ? json.data[0] : json.data;
  if (!data?.user_id) {
    // 값은 남기지 않고 응답 모양만 남긴다
    const shape = Array.isArray(json.data)
      ? `array(${json.data.length}) ${Object.keys(json.data[0] ?? {}).join(",")}`
      : `${typeof json.data} ${Object.keys(json.data ?? {}).join(",")} / top: ${Object.keys(json).join(",")}`;
    throw new SoopApiError({
      message: `SOOP live status without user_id: ${json.msg ?? json.result} (${shape})`,
      status: res.status,
      endpoint: SOOP_ENDPOINTS.validateLiveStatus,
      code: json.result,
    });
  }
  return data;
}
