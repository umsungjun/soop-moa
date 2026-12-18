import { NextResponse, type NextRequest } from "next/server";
import { errorResponse, requireAuthor } from "@/app/api/_helpers";
import { deletePreset } from "@/lib/supabase/queries";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** DELETE /api/me/presets/[id] — 내 구성 하나를 지운다 */
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    const author = await requireAuthor();
    if (author instanceof NextResponse) return author;
    const { id } = await params;
    await deletePreset(author.userId, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
