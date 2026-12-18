export interface SessionUser {
  userNick: string;
  profileImage: string;
  // SOOP 아이디. 콜백이 프로필 이미지 주소에서 뽑아 담고, 기본 이미지 계정은 비어 있다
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
