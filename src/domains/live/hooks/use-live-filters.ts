"use client";

import { useSyncExternalStore } from "react";
import { createLocalStore } from "@/utils/local-store";

interface LiveFilters {
  hideAdult: boolean;
  hideLocked: boolean;
}

// 비밀번호 방송은 비밀번호 없이는 볼 수 없어 기본으로 숨긴다
const DEFAULTS: LiveFilters = { hideAdult: false, hideLocked: true };

const store = createLocalStore("soop-moa:live:filters", (raw) => {
  try {
    const v = JSON.parse(raw ?? "{}") as Partial<LiveFilters>;
    return {
      hideAdult:
        typeof v.hideAdult === "boolean" ? v.hideAdult : DEFAULTS.hideAdult,
      hideLocked:
        typeof v.hideLocked === "boolean" ? v.hideLocked : DEFAULTS.hideLocked,
    };
  } catch {
    return DEFAULTS;
  }
});

/** 라이브 목록에서 19세·비밀번호 방송을 숨길지. 즐겨찾기는 직접 고른 것이라 거르지 않는다. */
export const useLiveFilters = (): LiveFilters =>
  useSyncExternalStore(store.subscribe, store.read, () => DEFAULTS);

export const setLiveFilter = (patch: Partial<LiveFilters>) =>
  store.write(JSON.stringify({ ...store.read(), ...patch }));
