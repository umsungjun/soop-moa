/** OAuth token response from POST /auth/token */
export interface SoopTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  scope: string | null;
}

/** Single live broadcast item from GET /broad/list (under the `broad` key). */
export interface SoopBroadcast {
  user_id: string;
  user_nick: string;
  broad_no: string;
  broad_title: string;
  broad_cate_no?: string;
  total_view_cnt?: string | number;
  broad_start?: string;
  broad_thumb?: string;
  profile_img?: string;
  is_password?: string;
  broad_grade?: string | number;
}

/** Category node from GET /broad/category/list (under `broad_category`). */
export interface SoopCategory {
  cate_no: string;
  cate_name: string;
  child?: SoopCategory[];
}

/** Profile from POST /user/stationinfo */
export interface SoopStationInfo {
  user_nick: string;
  // station_name 은 SOOP가 2026-10-20 응답에서 뺐다
  profile_image: string;
  lately_broad_date?: string;
  favorite_cnt?: number;
}

/** POST /validate/live/status: 토큰 주인의 방송 상태. 문서 예시와 달리 2026-12-19 실측 응답(방송 안 할 때)은 broad_no·status 뿐이고 user_id 가 없다 */
export interface SoopMyLiveStatus {
  user_id?: string;
  status: "streaming" | "streamend";
  broad_no?: number;
}

/** Normalized broadcast used across the app UI. */
export interface LiveBroadcast {
  bjId: string;
  bjNick: string;
  broadNo: string;
  title: string;
  categoryNo?: string;
  categoryName?: string;
  viewerCount: number;
  thumbnail?: string;
  profileImage?: string;
  startedAt?: string;
  adult: boolean;
  /** 비밀번호 방송 */
  locked: boolean;
}

/** 라이브 색인 한 칸. 목록 전체를 캐시에 담으므로 bjId·broadNo로 다시 만들 수 있는 이미지 주소는 뺐다. */
export type LiveStatus = Omit<LiveBroadcast, "thumbnail" | "profileImage">;

/** 방송 중인 BJ 전체(키는 소문자 bjId). */
export interface LiveIndex {
  updatedAt: number;
  live: Record<string, LiveStatus>;
}

/** GET /api/soop/live-status 응답. 요청한 id 중 방송 중인 것만 담기고, 이미지 주소를 다시 붙인다. */
export interface LiveStatusResponse {
  updatedAt: number;
  live: Record<string, LiveBroadcast>;
}

export interface Category {
  no: string;
  name: string;
  image?: string;
}
