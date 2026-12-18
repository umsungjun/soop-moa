import { NextResponse, type NextRequest } from "next/server";
import { errorResponse, requireAuthor } from "@/app/api/_helpers";
import { createPresetSchema } from "@/app/api/me/_schemas";
import { createPreset, listPresets } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

/** GET /api/me/presets — 내가 저장한 멀티뷰 구성 (오래된 순) */
export async function GET() {
  try {
    const author = await requireAuthor();
    if (author instanceof NextResponse) return author;
    return NextResponse.json({ presets: await listPresets(author.userId) });
  } catch (err) {
    return errorResponse(err);
  }
}

/** POST /api/me/presets — { name, codec } 로 지금 구성을 저장 */
export async function POST(request: NextRequest) {
  try {
    const author = await requireAuthor();
    if (author instanceof NextResponse) return author;
    const json = await request.json().catch(() => null);
    const parsed = createPresetSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid body" },
        { status: 400 },
      );
    }
    const preset = await createPreset({ user: author, ...parsed.data });
    return NextResponse.json({ preset }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
