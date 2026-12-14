"use client";

import Image from "next/image";
import { Plus, Radio, Star, User, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { LiveBroadcast } from "@/domains/live/types";
import { toggleFavorite } from "@/hooks/use-favorites";
import { cn } from "@/lib/utils";
import { formatViewerCount } from "@/utils/format";

interface LiveCardProps {
  broadcast: LiveBroadcast;
  /** When provided, the card acts as a button (e.g. add to a multiview panel). */
  onSelect?: (broadcast: LiveBroadcast) => void;
  /** Link target when not in select mode. Defaults to a fresh multiview. */
  href?: string;
  /** 넘기면 별표를 그린다. 서버에서 그리는 랜딩은 즐겨찾기를 읽을 수 없어 넘기지 않는다. */
  favorite?: boolean;
}

export function LiveCard({
  broadcast,
  onSelect,
  href,
  favorite,
}: LiveCardProps) {
  const link = href ?? `/multiview?v=${encodeURIComponent(broadcast.bjId)}`;

  const inner = (
    <>
      <div className="bg-muted relative aspect-video w-full overflow-hidden">
        {broadcast.thumbnail ? (
          <Image
            src={broadcast.thumbnail}
            alt={broadcast.title}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            unoptimized
          />
        ) : (
          <div className="text-muted-foreground flex size-full items-center justify-center">
            <Radio className="size-8" />
          </div>
        )}

        <div className="absolute top-2 left-2 flex items-center gap-1.5">
          <Badge className="bg-destructive gap-1 border-0 text-white">
            <span className="size-1.5 animate-pulse rounded-full bg-white" />
            LIVE
          </Badge>
        </div>

        <div className="absolute right-2 bottom-2">
          <Badge
            variant="secondary"
            className="tabular-nums gap-1 bg-black/70 text-white backdrop-blur-sm"
          >
            <Users className="size-3" />
            {formatViewerCount(broadcast.viewerCount)}
          </Badge>
        </div>

        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 backdrop-blur-[1px] transition-opacity duration-200 group-hover:opacity-100">
          <span className="bg-primary text-primary-foreground flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold">
            <Plus className="size-4" />
            멀티뷰에 추가
          </span>
        </div>
      </div>

      <div className="flex gap-2.5 p-3">
        {/* BJ 프로필 아바타 */}
        <span className="ring-border bg-muted relative mt-0.5 size-8 shrink-0 overflow-hidden rounded-full ring-1">
          {broadcast.profileImage ? (
            <Image
              src={broadcast.profileImage}
              alt={broadcast.bjNick}
              fill
              sizes="32px"
              className="object-cover"
              unoptimized
            />
          ) : (
            <span className="text-muted-foreground flex size-full items-center justify-center">
              <User className="size-4" />
            </span>
          )}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="line-clamp-2 text-sm leading-snug font-semibold text-balance">
            {broadcast.title}
          </h3>
          <div className="text-muted-foreground flex items-center justify-between gap-2 text-xs">
            <span className="truncate">{broadcast.bjNick}</span>
            {broadcast.categoryName ? (
              <span className="bg-muted shrink-0 rounded px-1.5 py-0.5">
                {broadcast.categoryName}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );

  const className = cn(
    "group bg-card ring-border focus-visible:ring-ring/60 flex flex-1 flex-col overflow-hidden rounded-xl text-left ring-1 transition-all duration-200 hover:ring-primary/50 focus-visible:ring-2 focus-visible:outline-none",
  );

  return (
    // 별표는 카드(button·a) 안에 둘 수 없어 형제로 겹친다. 별표가 카드와 함께 떠오르도록 이동은 바깥에 건다
    <div className="group/card relative flex flex-col transition-transform duration-200 hover:-translate-y-0.5">
      {onSelect ? (
        <button
          type="button"
          className={className}
          onClick={() => onSelect(broadcast)}
        >
          {inner}
        </button>
      ) : (
        <a href={link} className={className}>
          {inner}
        </a>
      )}
      {favorite === undefined ? null : (
        <button
          type="button"
          aria-pressed={favorite}
          aria-label={favorite ? "즐겨찾기에서 빼기" : "즐겨찾기에 담기"}
          title={favorite ? "즐겨찾기에서 빼기" : "즐겨찾기에 담기"}
          onClick={() => toggleFavorite(broadcast.bjId, broadcast.bjNick)}
          className={cn(
            "absolute top-2 right-2 z-10 flex size-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-opacity hover:bg-black/75 focus-visible:opacity-100",
            // 담은 카드는 늘 보이고, 나머지는 마우스를 올렸을 때만 보인다. 터치 기기는 늘 보인다
            !favorite &&
              "pointer-fine:opacity-0 pointer-fine:group-hover/card:opacity-100",
          )}
        >
          <Star
            className={cn(
              "size-4",
              favorite && "fill-yellow-400 text-yellow-400",
            )}
          />
        </button>
      )}
    </div>
  );
}
