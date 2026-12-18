"use client";

import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { LIVE_STATUS_MAX_IDS } from "@/lib/soop/endpoints";
import type { Favorite } from "@/lib/supabase/types";
import { createLocalStore } from "@/utils/local-store";

const MAX_FAVORITES = LIVE_STATUS_MAX_IDS;

export type { Favorite };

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

// ── 로그인 동기화 ──
// 마지막으로 서버와 맞춘 아이디 목록(base)을 사용자별로 둔다. 이것과 비교해야 이 기기에서 뺀 것과 다른 기기에서 더한 것을 구별한다
const BASE_PREFIX = "soop-moa:favorites:base:";

const readBase = (userId: string): Set<string> | null => {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(BASE_PREFIX + userId) ?? "null",
    );
    return Array.isArray(parsed)
      ? new Set(parsed.filter((v): v is string => typeof v === "string"))
      : null;
  } catch {
    return null;
  }
};

export const subscribeFavorites = store.subscribe;

/** 마지막 동기화 뒤로 이 기기에서 더하거나 뺀 것이 없으면 true */
export const favoritesInSync = (userId: string): boolean => {
  const base = readBase(userId);
  const list = store.read();
  return (
    !!base && list.length === base.size && list.every((f) => base.has(f.bjId))
  );
};

/** 이 기기에서 더하고 뺀 것만 서버에 보내고 돌아온 전체 목록으로 로컬을 바꾼다. base 가 없으면 로컬 전부를 더한다 */
export const syncFavorites = async (userId: string): Promise<boolean> => {
  const local = store.read();
  const base = readBase(userId);
  const localIds = new Set(local.map((f) => f.bjId));
  const add = local
    .filter((f) => !base?.has(f.bjId))
    .map((f) => ({ bjId: f.bjId, bjNick: (f.bjNick || f.bjId).slice(0, 50) }));
  const remove = base ? [...base].filter((id) => !localIds.has(id)) : [];

  const res = await fetch("/api/me/favorites", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ add, remove }),
  }).catch(() => null);
  if (!res?.ok) return false;
  const { favorites } = (await res.json()) as { favorites: Favorite[] };

  // 응답을 기다리는 사이 로컬이 바뀌었으면 덮지 않는다. 그 변경은 다음 동기화가 보낸다
  if (store.read() !== local) return true;
  store.write(JSON.stringify(favorites));
  localStorage.setItem(
    BASE_PREFIX + userId,
    JSON.stringify(favorites.map((f) => f.bjId)),
  );
  return true;
};

/** 연동 해제 뒤 다시 로그인하면 빈 서버 목록이 "다른 기기에서 다 뺀 것"으로 보여 로컬이 지워지므로 base 를 함께 지운다 */
export const clearFavoritesSyncBase = () => {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(BASE_PREFIX)) localStorage.removeItem(key);
  }
};
