"use client";

import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { LIVE_STATUS_MAX_IDS } from "@/lib/soop/endpoints";
import { createLocalStore } from "@/utils/local-store";

const MAX_FAVORITES = LIVE_STATUS_MAX_IDS;

export interface Favorite {
  /** 소문자 */
  bjId: string;
  /** 꺼져 있는 BJ는 닉을 알 길이 없어 담을 때의 닉을 남긴다 */
  bjNick: string;
  addedAt: number;
}

const EMPTY: Favorite[] = [];

const isFavorite = (v: unknown): v is Favorite =>
  typeof v === "object" &&
  v !== null &&
  typeof (v as Favorite).bjId === "string" &&
  typeof (v as Favorite).bjNick === "string";

const store = createLocalStore("soop-moa:favorites:v1", (raw) => {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isFavorite) : EMPTY;
  } catch {
    return EMPTY;
  }
});

/** localStorage 즐겨찾기. 다른 탭에서 바꿔도 따라온다. 서버 스냅샷은 빈 목록이다. */
export const useFavorites = (): Favorite[] =>
  useSyncExternalStore(store.subscribe, store.read, () => EMPTY);

export const toggleFavorite = (bjId: string, bjNick: string) => {
  const id = bjId.toLowerCase();
  const list = store.read();
  const exists = list.some((f) => f.bjId === id);
  if (!exists && list.length >= MAX_FAVORITES) {
    toast.error(`즐겨찾기는 ${MAX_FAVORITES}명까지 담을 수 있어요`);
    return;
  }
  const next = exists
    ? list.filter((f) => f.bjId !== id)
    : [...list, { bjId: id, bjNick, addedAt: Date.now() }];
  store.write(JSON.stringify(next));
  toast.success(
    exists
      ? `${bjNick} 님을 즐겨찾기에서 뺐어요`
      : `${bjNick} 님을 즐겨찾기에 담았어요`,
    {
      id: "favorite-toggle",
      description: exists
        ? undefined
        : "라이브 목록의 즐겨찾기에서 방송 중인 사람을 모아 볼 수 있어요.",
    },
  );
};
