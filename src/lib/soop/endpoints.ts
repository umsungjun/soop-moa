export const SOOP_API_BASE = "https://openapi.sooplive.com";

export const SOOP_ENDPOINTS = {
  authCode: "/auth/code",
  authToken: "/auth/token",
  broadList: "/broad/list",
  broadCategoryList: "/broad/category/list",
  userStationInfo: "/user/stationinfo",
  validateLiveStatus: "/validate/live/status",
} as const;

/** SOOP live broadcast watch page (used for iframe embed). */
export const SOOP_PLAY_BASE = "https://play.sooplive.com";

/** SOOP 다시보기 플레이어. `${SOOP_VOD_BASE}/player/{번호}`. */
export const SOOP_VOD_BASE = "https://vod.sooplive.com";

/** SOOP 방송국(채널) 페이지 — `${SOOP_STATION_BASE}/{userId}`. */
export const SOOP_STATION_BASE = "https://www.sooplive.com/station";

/** /api/soop/live-status 가 한 번에 받는 BJ 수. 즐겨찾기 상한도 이 값이라 즐겨찾기 전체를 한 번에 묻는다. */
export const LIVE_STATUS_MAX_IDS = 50;
