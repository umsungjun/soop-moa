export interface SessionUser {
  userNick: string;
  profileImage: string;
  // SOOP 아이디(방송 여부 체크 응답의 user_id). 2026-12-19 이전 세션은 프로필 이미지 주소에서 뽑은 값이거나 비어 있다
  userId?: string;
}

export interface SessionData {
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: number; // epoch ms
  user?: SessionUser;
  oauthState?: string;
  createdAt?: number;
}

export const defaultSession: SessionData = {};

export function isAuthenticated(session: SessionData): boolean {
  return Boolean(session.accessToken && session.user);
}
