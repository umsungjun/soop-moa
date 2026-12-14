"use client";

import { useSyncExternalStore } from "react";
import { toast } from "sonner";

const LS_KEY = "soop-moa:favorites:alerts";
const EVT = "soop-moa:favorite-alerts";

/** unsupported: 알림 API 없음(iOS 사파리 탭 등). 서버 스냅샷도 이 값이라 하이드레이션 전에는 토글을 그리지 않는다. */
type FavoriteAlertsState = "unsupported" | "off" | "on";

const subscribe = (onChange: () => void) => {
  window.addEventListener(EVT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVT, onChange);
    window.removeEventListener("storage", onChange);
  };
};

const getSnapshot = (): FavoriteAlertsState => {
  if (!("Notification" in window)) return "unsupported";
  // 켠 뒤 브라우저 설정에서 권한을 거두면 꺼진 것으로 본다
  return localStorage.getItem(LS_KEY) === "1" &&
    Notification.permission === "granted"
    ? "on"
    : "off";
};

const save = (on: boolean) => {
  localStorage.setItem(LS_KEY, on ? "1" : "0");
  window.dispatchEvent(new Event(EVT));
};

export const toggleFavoriteAlerts = async (current: FavoriteAlertsState) => {
  if (current === "on") {
    save(false);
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
  save(true);
  toast.success("즐겨찾기한 BJ가 방송을 켜면 알려 드릴게요", {
    id: "favorite-alerts",
    description: "SOOP 모아 탭이 열려 있는 동안만 알려요.",
  });
};

export const useFavoriteAlerts = (): FavoriteAlertsState =>
  useSyncExternalStore(subscribe, getSnapshot, () => "unsupported");
