"use client";

import { useMemo } from "react";
import { Bell, BellOff, LayoutGrid, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  toggleFavoriteAlerts,
  useFavoriteAlerts,
} from "@/domains/live/hooks/use-favorite-alerts";
import type { LiveBroadcast } from "@/domains/live/types";
import {
  toggleFavorite,
  useFavorites,
  type Favorite,
} from "@/hooks/use-favorites";
import { toLiveStatusKey, useLiveStatus } from "@/hooks/use-live-status";
import { LiveGrid } from "./live-grid";

interface FavoritesViewProps {
  /** 검색어(소문자). 닉·아이디·제목에 걸친다. */
  query: string;
  onSelect?: (broadcast: LiveBroadcast) => void;
  dense?: boolean;
}

// 멀티뷰 칸 수와 같다
const OPEN_MAX = 4;

export default function FavoritesView({
  query,
  onSelect,
  dense,
}: FavoritesViewProps) {
  const favorites = useFavorites();
  const alerts = useFavoriteAlerts();
  const key = toLiveStatusKey(favorites.map((f) => f.bjId));
  const { data, isLoading } = useLiveStatus(key);

  const { live, offline } = useMemo(() => {
    const has = (...fields: (string | undefined)[]) =>
      !query || fields.some((f) => f?.toLowerCase().includes(query));
    const live: LiveBroadcast[] = [];
    const offline: Favorite[] = [];
    for (const f of favorites) {
      const b = data?.live[f.bjId];
      if (b) {
        if (has(b.bjNick, b.bjId, b.title)) live.push(b);
      } else if (has(f.bjNick, f.bjId)) offline.push(f);
    }
    live.sort((a, b) => b.viewerCount - a.viewerCount);
    return { live, offline };
  }, [favorites, data, query]);

  if (favorites.length === 0) {
    return (
      <div className="text-muted-foreground flex flex-col items-center gap-3 py-16 text-center">
        <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-2xl">
          <Star className="size-6" />
        </div>
        <p className="text-sm text-pretty">
          방송 카드나 멀티뷰 칸의 별표를 누르면 여기에 모입니다.
          <br />
          방송 중인 사람만 골라 한 번에 멀티뷰로 열 수 있어요.
        </p>
      </div>
    );
  }

  const openHref = `/multiview?v=${live
    .slice(0, OPEN_MAX)
    .map((b) => b.bjId)
    .join("|")}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-sm">
          방송 중{" "}
          <span className="text-foreground font-semibold tabular-nums">
            {isLoading ? "…" : live.length}
          </span>{" "}
          · 즐겨찾기 {favorites.length}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {alerts === "unsupported" ? null : (
            <Button
              variant="outline"
              size="sm"
              aria-pressed={alerts === "on"}
              onClick={() => toggleFavoriteAlerts(alerts)}
            >
              {alerts === "on" ? <Bell /> : <BellOff />}
              방송 시작 알림 {alerts === "on" ? "켜짐" : "꺼짐"}
            </Button>
          )}
          {live.length > 0 ? (
            // 지금 구성을 덮어쓰는 새 멀티뷰라 링크로 연다
            <Button
              size="sm"
              nativeButton={false}
              render={<a href={openHref} />}
            >
              <LayoutGrid />
              방송 중 {Math.min(live.length, OPEN_MAX)}명 새 멀티뷰로
            </Button>
          ) : null}
        </div>
      </div>

      {live.length > 0 || isLoading ? (
        <LiveGrid
          broadcasts={live}
          isLoading={isLoading}
          dense={dense}
          onSelect={onSelect}
        />
      ) : (
        <p className="text-muted-foreground py-6 text-center text-sm">
          지금 방송 중인 즐겨찾기가 없어요.
        </p>
      )}

      {offline.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-muted-foreground text-xs font-medium">
            방송 중이 아님
          </h3>
          <ul className="flex flex-wrap gap-1.5">
            {offline.map((f) => (
              <li
                key={f.bjId}
                className="bg-card ring-border flex items-center gap-1 rounded-full py-1 pr-1 pl-3 text-sm ring-1"
              >
                <span className="max-w-40 truncate">{f.bjNick}</span>
                <button
                  type="button"
                  aria-label={`${f.bjNick} 즐겨찾기에서 빼기`}
                  title="즐겨찾기에서 빼기"
                  onClick={() => toggleFavorite(f.bjId, f.bjNick)}
                  className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-6 items-center justify-center rounded-full transition-colors"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
