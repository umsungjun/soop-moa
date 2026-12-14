"use client";

import { useEffect, useRef } from "react";
import { useFavoriteAlerts } from "@/domains/live/hooks/use-favorite-alerts";
import { useFavorites } from "@/hooks/use-favorites";
import { toLiveStatusKey, useLiveStatus } from "@/hooks/use-live-status";

interface Seen {
  ids: Set<string>;
  broadNos: Set<string>;
}

/** 알림을 켜 두면 어느 화면에 있든 즐겨찾기 BJ의 방송 시작을 브라우저 알림으로 띄운다. 루트 레이아웃에 한 번 둔다. */
export default function FavoriteLiveAlerts() {
  const alerts = useFavoriteAlerts();
  const favorites = useFavorites();
  const key = toLiveStatusKey(favorites.map((f) => f.bjId));
  const { data, isPlaceholderData } = useLiveStatus(key, {
    enabled: alerts === "on",
    inBackground: true,
  });
  const seenRef = useRef<Seen | null>(null);

  useEffect(() => {
    if (alerts !== "on") {
      seenRef.current = null;
      return;
    }
    if (!data || isPlaceholderData) return;
    const prev = seenRef.current;
    const next: Seen = {
      ids: new Set(key.split(",")),
      broadNos: new Set(prev?.broadNos),
    };
    for (const b of Object.values(data.live)) {
      // 알림을 켠 직후와 방금 담은 BJ는 이미 켜져 있던 방송이다. 방송 번호로 보므로 목록에서 잠깐 빠졌다 돌아와도 다시 울리지 않는다
      if (
        prev?.ids.has(b.bjId.toLowerCase()) &&
        !prev.broadNos.has(b.broadNo)
      ) {
        const n = new Notification(`${b.bjNick} 방송 시작`, {
          body: b.title,
          icon: b.profileImage,
          // 탭을 여러 개 열어도 같은 방송 알림은 하나로 합쳐진다
          tag: `soop-moa-live-${b.broadNo}`,
        });
        n.onclick = () => {
          window.focus();
          window.open(`/multiview?v=${b.bjId}`, "_blank");
          n.close();
        };
      }
      next.broadNos.add(b.broadNo);
    }
    seenRef.current = next;
  }, [alerts, data, isPlaceholderData, key]);

  return null;
}
