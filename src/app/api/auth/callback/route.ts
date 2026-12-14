import { NextResponse, type NextRequest } from "next/server";
import { siteConfig } from "@/config/site";
import { getSession } from "@/lib/session/helpers";
import { getStationInfo, requestAccessToken } from "@/lib/soop/client";
import { SoopApiError } from "@/lib/soop/errors";
import { bjIdFromProfileImage } from "@/lib/soop/profile";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  const session = await getSession();
  const expectedState = session.oauthState;
  session.oauthState = undefined;

  const fail = (reason: string) => {
    const url = new URL("/", siteConfig.url);
    url.searchParams.set("auth_error", reason);
    return NextResponse.redirect(url);
  };

  if (!code) {
    await session.save();
    return fail("missing_code");
  }
  if (!state || !expectedState || state !== expectedState) {
    await session.save();
    return fail("state_mismatch");
  }

  try {
    const token = await requestAccessToken(code);
    const info = await getStationInfo(token.access_token);

    // 둘 다 성공한 뒤에 담는다. 중간에 실패하면 사용자 없는 토큰만 쿠키에 남는다
    session.accessToken = token.access_token;
    session.refreshToken = token.refresh_token;
    session.expiresAt = Date.now() + token.expires_in * 1000;
    session.createdAt = Date.now();
    session.user = {
      userNick: info.user_nick,
      profileImage: info.profile_image,
      // SOOP stationinfo는 user_id를 주지 않으므로 프로필 URL에서 BJ id를 보강한다.
      userId: info.user_id ?? bjIdFromProfileImage(info.profile_image),
    };
    await session.save();
  } catch (err) {
    console.error("[auth/callback] token exchange failed", err);
    await session.save();
    // 앱에 user_stationinfo 스코프가 없으면 stationinfo 가 403 "not allowed to access this API" 를 준다
    const forbidden = err instanceof SoopApiError && err.status === 403;
    return fail(forbidden ? "scope_denied" : "token_exchange_failed");
  }

  return NextResponse.redirect(new URL("/me", siteConfig.url));
}
