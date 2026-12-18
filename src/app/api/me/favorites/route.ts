import { NextResponse, type NextRequest } from "next/server";
import { errorResponse, requireAuthor } from "@/app/api/_helpers";
import { favoriteChangesSchema } from "@/app/api/me/_schemas";
import { applyFavoriteChanges } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

/** PATCH /api/me/favorites — { add, remove } 를 반영하고 반영된 전체 목록을 돌려준다. 빈 변경이면 목록만 받는다 */
export async function PATCH(request: NextRequest) {
  try {
    const author = await requireAuthor();
    if (author instanceof NextResponse) return author;
    const json = await request.json().catch(() => null);
    const parsed = favoriteChangesSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid body" },
        { status: 400 },
      );
    }
    const favorites = await applyFavoriteChanges({
      user: author,
      ...parsed.data,
    });
    return NextResponse.json({ favorites });
  } catch (err) {
    return errorResponse(err);
  }
}
