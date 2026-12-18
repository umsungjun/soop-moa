"use client";

import { useEffect } from "react";
import { useSession } from "@/domains/auth/hooks/use-session";
import {
  favoritesInSync,
  subscribeFavorites,
  syncFavorites,
} from "@/hooks/use-favorites";

const LOCAL_DEBOUNCE_MS = 1_000;
// 탭 복귀와 실패 뒤 재시도는 이만큼 간격을 둔다. 다른 탭의 localStorage 변경도 계기라 실패가 이어지면 요청이 몰린다
const MIN_GAP_MS = 60_000;

/** 로그인한 사용자의 즐겨찾기를 서버와 맞춘다. 루트 레이아웃에 한 번 둔다 */
export default function FavoritesSync() {
  const { user } = useSession();
  const userId = user?.userId;

  useEffect(() => {
    if (!userId) return;
    let running = false;
    let again = false;
    let stopped = false;
    let lastAt = 0;
    let failedAt = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const run = async () => {
      if (running) {
        again = true;
        return;
      }
      running = true;
      do {
        again = false;
        lastAt = Date.now();
        // 실패(테이블 없음·네트워크)는 조용히 넘긴다
        if (!(await syncFavorites(userId))) {
          failedAt = Date.now();
          break;
        }
      } while (again && !stopped);
      running = false;
    };

    const onLocalChange = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (Date.now() - failedAt < MIN_GAP_MS) return;
        if (!favoritesInSync(userId)) void run();
      }, LOCAL_DEBOUNCE_MS);
    };
    const onVisible = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastAt > MIN_GAP_MS
      )
        void run();
    };

    void run();
    const unsubscribe = subscribeFavorites(onLocalChange);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [userId]);

  return null;
}
