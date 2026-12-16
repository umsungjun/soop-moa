import { NextResponse } from "next/server";
import { getAuthor } from "@/app/api/community/_helpers";
import { getSession, isAuthenticated } from "@/lib/session/helpers";
import { unlinkProfile } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

/** SOOP 연동 해제: 커뮤니티 프로필을 지우고 토큰이 든 세션 쿠키를 지운다. */
export async function POST() {
  const session = await getSession();
  if (!isAuthenticated(session)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  // 아이디를 못 구한 계정은 글·댓글·좋아요를 남길 수 없어 DB에 지울 것이 없다
  const author = await getAuthor();
  if (author) {
    try {
      await unlinkProfile(author.userId);
    } catch (err) {
      console.error("[auth/unlink] failed", err);
      return NextResponse.json({ ok: false }, { status: 500 });
    }
  }

  session.destroy();
  return NextResponse.json({ ok: true });
}
