"use client";

import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { fetchBroadListPage } from "@/utils/broad-list";
import { formatViewerCount } from "@/utils/format";

interface PanelOfflineNoticeProps {
  /** 마지막으로 본 방송의 카테고리. 없으면 전체 인기 방송을 권한다. */
  categoryNo?: string;
  /** 이미 다른 칸에 띄운 BJ(소문자) */
  excludeIds: string[];
  onPick: (bjId: string) => void;
  onDismiss: () => void;
}

const MAX_SUGGESTIONS = 3;

export default function PanelOfflineNotice({
  categoryNo,
  excludeIds,
  onPick,
  onDismiss,
}: PanelOfflineNoticeProps) {
  // 같은 카테고리 칸이 여럿 끝나도 요청은 하나로 묶인다
  const { data } = useQuery({
    queryKey: ["live-suggest", categoryNo ?? null],
    queryFn: ({ signal }) =>
      fetchBroadListPage(
        { category: categoryNo, order: "view_cnt", page: 1 },
        signal,
      ),
    staleTime: 60_000,
  });
  // 성인·비밀번호 방송은 눌러도 바로 볼 수 없어 권하지 않는다
  const picks = (data ?? [])
    .filter(
      (b) =>
        !b.adult && !b.locked && !excludeIds.includes(b.bjId.toLowerCase()),
    )
    .slice(0, MAX_SUGGESTIONS);

  return (
    // SOOP 플레이어 하단 컨트롤 위에 얹히므로 목록에 있는데 잘못 뜬 경우를 위해 닫기를 둔다
    <div className="absolute inset-x-2 bottom-2 z-10 rounded-lg bg-black/75 p-2.5 text-white backdrop-blur-sm">
      <div className="flex items-start gap-2">
        <p className="flex-1 text-xs leading-relaxed">
          <span className="font-semibold">지금 방송 목록에 없어요.</span>{" "}
          <span className="text-white/70">방송이 끝났을 수 있어요.</span>
        </p>
        <button
          type="button"
          aria-label="안내 닫기"
          onClick={onDismiss}
          className="-m-1 flex size-7 shrink-0 items-center justify-center rounded-md text-white/80 transition-colors hover:bg-white/20 [&_svg]:size-4"
        >
          <X />
        </button>
      </div>
      {picks.length > 0 ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-white/60">
            {categoryNo ? "같은 카테고리 인기 방송" : "지금 인기 방송"}
          </span>
          {picks.map((b) => (
            <button
              key={b.bjId}
              type="button"
              onClick={() => onPick(b.bjId)}
              title={b.title}
              className="max-w-full truncate rounded-md bg-white/15 px-2 py-1 text-xs transition-colors hover:bg-white/25"
            >
              {b.bjNick}
              <span className="text-white/60">
                {" "}
                · {formatViewerCount(b.viewerCount)}명
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
