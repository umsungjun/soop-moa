"use client";

import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { createLocalStore } from "@/utils/local-store";

const store = createLocalStore(
  "soop-moa:favorites:alerts",
  (raw) => raw === "1",
);

/** unsupported: 알림 API 없음(iOS 사파리 탭 등). 서버 스냅샷도 이 값이라 하이드레이션 전에는 토글을 그리지 않는다. */
type FavoriteAlertsState = "unsupported" | "off" | "on";

const getSnapshot = (): FavoriteAlertsState => {
  if (!("Notification" in window)) return "unsupported";
  // 켠 뒤 브라우저 설정에서 권한을 거두면 꺼진 것으로 본다
  return store.read() && Notification.permission === "granted" ? "on" : "off";
};

export const toggleFavoriteAlerts = async (current: FavoriteAlertsState) => {
  if (current === "on") {
    store.write("0");
    toast.info("방송 시작 알림을 껐어요", { id: "favorite-alerts" });
    return;
  }
  const permission =
    Notification.permission === "default"
      ? await Notification.requestPermission()
      : Notification.permission;
  if (permission !== "granted") {
    toast.error("브라우저에서 이 사이트의 알림이 막혀 있어요", {
      id: "favorite-alerts",
      description:
        "주소창 왼쪽 사이트 설정에서 알림을 허용한 뒤 다시 켜 주세요.",
    });
    return;
  }
  store.write("1");
  toast.success("즐겨찾기한 BJ가 방송을 켜면 알려 드릴게요", {
    id: "favorite-alerts",
    description: "SOOP 모아 탭이 열려 있는 동안만 알려요.",
  });
};

export const useFavoriteAlerts = (): FavoriteAlertsState =>
  useSyncExternalStore(store.subscribe, getSnapshot, () => "unsupported");
