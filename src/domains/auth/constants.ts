// SOOP가 /user/stationinfo 를 Consent 스코프(user_stationinfo)로 묶어 새 로그인이 403 으로 실패한다. 승인이 나면 false 로 되돌린다
export const LOGIN_PAUSED = true;

export const LOGIN_PAUSED_MESSAGE =
  "SOOP API 정책이 바뀌어 지금은 새로 로그인할 수 없습니다. 멀티뷰는 로그인 없이 그대로 쓸 수 있습니다.";
