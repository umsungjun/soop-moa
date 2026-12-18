import { NextResponse, type NextRequest } from "next/server";
import { siteConfig } from "@/config/site";
import { getSession } from "@/lib/session/helpers";
import {
  getMyLiveStatus,
  getStationInfo,
  requestAccessToken,
} from "@/lib/soop/client";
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
    // 방송 여부 체크는 아이디 확인용으로 신청했지만 실제 응답에 user_id 가 없어 보조로만 부르고, 실패해도 로그인은 잇는다
    const [info, live] = await Promise.all([
      getStationInfo(token.access_token),
      getMyLiveStatus(token.access_token).catch(() => undefined),
    ]);

    // 둘 다 성공한 뒤에 담는다. 중간에 실패하면 사용자 없는 토큰만 쿠키에 남는다
    session.accessToken = token.access_token;
    session.refreshToken = token.refresh_token;
    session.expiresAt = Date.now() + token.expires_in * 1000;
    session.createdAt = Date.now();
    session.user = {
      userNick: info.user_nick,
      profileImage: info.profile_image,
      // stationinfo 에도 아이디가 없어 프로필 이미지 주소(/LOGO/{앞2글자}/{아이디}/)에서 뽑는다. 기본 이미지면 비어 글을 쓸 수 없다
      userId: live?.user_id ?? bjIdFromProfileImage(info.profile_image),
    };
    await session.save();
  } catch (err) {
    console.error("[auth/callback] token exchange failed", err);
    await session.save();
    // 앱에 Consent 스코프(user_stationinfo·validate_live_status)가 없으면 403 "not allowed to access this API" 를 준다
    const forbidden = err instanceof SoopApiError && err.status === 403;
    return fail(forbidden ? "scope_denied" : "token_exchange_failed");
  }

  return NextResponse.redirect(new URL("/me", siteConfig.url));
}
