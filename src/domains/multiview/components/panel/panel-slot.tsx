"use client";

import { useState } from "react";
import type { PanelLiveState } from "@/domains/multiview/hooks/use-panel-live-status";
import { useSoopMobileEmbed } from "@/domains/multiview/hooks/use-soop-mobile-embed";
import type { Panel } from "@/domains/multiview/types";
import { buildWatchUrl } from "@/domains/multiview/utils/embed-url";
import { vodIdFromKey } from "@/domains/multiview/utils/stream-key";
import { toggleFavorite, useFavorites } from "@/hooks/use-favorites";
import { buildVodWatchUrl } from "@/lib/soop/vod";
import { PanelControlBar } from "./panel-control-bar";
import { PanelEmptyState } from "./panel-empty-state";
import PanelOfflineNotice from "./panel-offline-notice";
import { PanelPlayer } from "./panel-player";

interface PanelSlotProps {
  panel: Panel;
  focused: boolean;
  canRemove: boolean;
  onFocus: () => void;
  onRequestAdd: () => void;
  onRemove: () => void;
  onToggleChat: () => void;
  onPromote?: () => void;
  live?: PanelLiveState;
  /** 목록에서 빠진 칸에 권할 때 뺄 BJ(소문자). 다른 칸에 이미 띄운 방송이다. */
  occupiedIds: string[];
  /** 권한 방송으로 이 칸을 바꾼다 */
  onReplace: (bjId: string) => void;
}

export function PanelSlot({
  panel,
  focused,
  canRemove,
  onFocus,
  onRequestAdd,
  onRemove,
  onToggleChat,
  onPromote,
  live,
  occupiedIds,
  onReplace,
}: PanelSlotProps) {
  const [reloadNonce, setReloadNonce] = useState(0);
  // 닫은 안내는 같은 BJ 동안만 숨긴다. 칸에 다른 방송을 넣으면 다시 뜬다
  const [dismissedFor, setDismissedFor] = useState<string | null>(null);
  const soopMobile = useSoopMobileEmbed();
  const favorites = useFavorites();
  const vodId = panel.bjId ? vodIdFromKey(panel.bjId) : null;
  const favorite = favorites.some((f) => f.bjId === panel.bjId?.toLowerCase());
  // 꺼진 방송은 닉을 모르니 아이디로 담는다
  const toggleFav = () => {
    if (panel.bjId)
      toggleFavorite(panel.bjId, live?.status?.bjNick ?? panel.bjId);
  };
  // 모바일 임베드엔 채팅이 없어 SOOP 페이지로 보낸다
  const chatUrl = !soopMobile
    ? undefined
    : vodId
      ? buildVodWatchUrl(vodId)
      : panel.bjId
        ? buildWatchUrl(panel.bjId)
        : undefined;

  return (
    // 포커스는 키보드 단축키(C·Delete)의 대상 패널을 정하는 데만 쓰고, 플레이어 위에 파란 테두리를 그리지 않는다. 상태는 data-focused로만 남긴다.
    <div
      data-panel-id={panel.id}
      data-focused={focused}
      onMouseDown={onFocus}
      className="group/panel ring-border relative size-full overflow-hidden rounded-lg ring-1"
    >
      {panel.bjId ? (
        <>
          <PanelControlBar
            options={panel.options}
            onToggleChat={onToggleChat}
            onReload={() => setReloadNonce((n) => n + 1)}
            onRemove={onRemove}
            onPromote={onPromote}
            chatUrl={chatUrl}
            live={live?.offline ? undefined : live?.status}
            favorite={vodId ? undefined : favorite}
            onToggleFavorite={vodId ? undefined : toggleFav}
          />
          <PanelPlayer
            bjId={panel.bjId}
            options={panel.options}
            reloadNonce={reloadNonce}
          />
          {live?.offline && dismissedFor !== panel.bjId ? (
            <PanelOfflineNotice
              categoryNo={live.status?.categoryNo}
              excludeIds={occupiedIds}
              onPick={onReplace}
              onDismiss={() => setDismissedFor(panel.bjId)}
            />
          ) : null}
        </>
      ) : (
        <PanelEmptyState
          onAdd={onRequestAdd}
          onRemove={onRemove}
          canRemove={canRemove}
        />
      )}
    </div>
  );
}
