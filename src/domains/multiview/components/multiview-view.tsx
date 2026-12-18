"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CHANNEL_TALK_ENABLED,
  openChannelTalk,
} from "@/components/support/channel-talk";
import { MAX_PANELS } from "@/domains/multiview/constants";
import { useMultiviewState } from "@/domains/multiview/hooks/use-multiview-state";
import { usePanelLiveStatus } from "@/domains/multiview/hooks/use-panel-live-status";
import { useSoopMobileEmbed } from "@/domains/multiview/hooks/use-soop-mobile-embed";
import type { Panel as PanelData } from "@/domains/multiview/types";
import { getPresets, resolveLayout } from "@/domains/multiview/utils/layouts";
import { encodeQuery } from "@/domains/multiview/utils/url-codec";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { AddStreamDialog } from "./add-stream/add-stream-dialog";
import { GridLayout } from "./grid/grid-layout";
import { MobileStack } from "./grid/mobile-stack";
import { HdAccessNotice } from "./hd-access-notice";
import { LiveSidebar } from "./live-sidebar/live-sidebar";
import { MultiviewToolbar } from "./multiview-toolbar";
import { PanelSlot } from "./panel/panel-slot";

interface MultiviewViewProps {
  /** Live browser slot injected by the app layer (keeps domains decoupled). */
  renderLiveList: (onPick: (bjId: string) => void) => React.ReactNode;
}

export function MultiviewView({ renderLiveList }: MultiviewViewProps) {
  const { state, actions } = useMultiviewState();
  const isMobile = useMediaQuery("(max-width: 767px)");
  const soopMobile = useSoopMobileEmbed();
  const [isResizing, setIsResizing] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [targetPanelId, setTargetPanelId] = useState<string | null>(null);
  // 1280px 미만에서 320px 사이드바를 기본으로 열면 768px 태블릿의 그리드가 432px로 줄어 작은 패널이 139px까지 좁아진다. 사용자가 토글하면 그 선택을 따른다.
  const isWide = useMediaQuery("(min-width: 1280px)");
  const [sidebarPref, setSidebarPref] = useState<boolean | null>(null);
  const sidebarOpen = sidebarPref ?? isWide;
  const liveById = usePanelLiveStatus(state?.panels.map((p) => p.bjId) ?? []);
  const occupiedIds = useMemo(() => Object.keys(liveById), [liveById]);

  const openAddForPanel = useCallback((panelId: string) => {
    setTargetPanelId(panelId);
    setDialogOpen(true);
  }, []);

  const openAddNew = useCallback(() => {
    setTargetPanelId(null);
    setDialogOpen(true);
  }, []);

  const handlePick = useCallback(
    (bjId: string) => {
      // 같은 방송이 다른 패널에 이미 있으면 그 패널로 포커스만 옮긴다.
      const existing = state?.panels.find(
        (p) => p.bjId === bjId && p.id !== targetPanelId,
      );
      if (existing) {
        actions.setFocus(existing.id);
        toast.info("이미 추가된 방송이에요");
        return;
      }
      if (targetPanelId) actions.assignToPanel(targetPanelId, bjId);
      else actions.addStream(bjId);
    },
    [actions, targetPanelId, state],
  );

  // 사이드바에서 추가 — 중복이면 기존 패널 포커스, 가득 찼으면 알린다.
  const handleSidebarPick = useCallback(
    (bjId: string) => {
      if (!state) return;
      const existing = state.panels.find((p) => p.bjId === bjId);
      if (existing) {
        actions.setFocus(existing.id);
        toast.info("이미 추가된 방송이에요");
        return;
      }
      const full =
        state.panels.length >= MAX_PANELS && state.panels.every((p) => p.bjId);
      if (full) {
        toast.error(`패널은 최대 ${MAX_PANELS}개까지 추가할 수 있어요`);
        return;
      }
      actions.addStream(bjId);
    },
    [actions, state],
  );

  // SOOP 채팅창의 X로 닫은 상태는 크로스오리진 iframe 밖에서 알 수 없어 버튼이 켜짐으로 남는다. 이때 누르면 꺼지므로, 끌 때마다 다시 켜는 법을 알린다.
  const toggleChat = useCallback(
    (panelId: string) => {
      // 모바일 임베드는 채팅이 없어 토글해도 iframe만 다시 불러온다. 단축키 C도 막는다.
      if (soopMobile) return;
      if (state?.panels.find((p) => p.id === panelId)?.options.chat) {
        toast.info("채팅을 숨겼어요", {
          id: "chat-hidden",
          description:
            "SOOP 채팅창의 X로 닫았었다면 한 번 더 누르면 다시 열려요.",
        });
      }
      actions.toggleChat(panelId);
    },
    [actions, state, soopMobile],
  );

  // ── Keyboard shortcuts ──
  useEffect(() => {
    if (!state) return;
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        dialogOpen ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable
      ) {
        return;
      }
      const s = state!;
      const key = e.key.toLowerCase();
      if (e.key >= "1" && e.key <= "4") {
        const idx = Number(e.key) - 1;
        if (s.panels[idx]) actions.setFocus(s.panels[idx].id);
      } else if (key === "c") {
        if (s.focusedId) toggleChat(s.focusedId);
      } else if (key === "l" && !isMobile) {
        // 현재 패널 수에서 고를 수 있는 배치를 차례로 돈다.
        const presets = getPresets(s.panels.length);
        const cur = presets.indexOf(resolveLayout(s.layout, s.panels.length));
        actions.setLayout(presets[(cur + 1) % presets.length].id);
      } else if (key === "m") {
        if (s.focusedId && s.panels[0].id !== s.focusedId)
          actions.swapPanels(s.focusedId, s.panels[0].id);
      } else if (e.key === "+" || e.key === "=") {
        openAddNew();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (s.focusedId) actions.removePanel(s.focusedId);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, actions, dialogOpen, openAddNew, isMobile, toggleChat]);

  // 크로스오리진 iframe 안을 누르면 부모에 mousedown이 오지 않는다. 창이 blur될 때 포커스를 가져간 iframe의 패널로 포커스를 옮긴다.
  useEffect(() => {
    function onBlur() {
      // blur 시점에는 activeElement가 아직 갱신 전일 수 있어 한 틱 미룬다.
      setTimeout(() => {
        const el = document.activeElement;
        if (!(el instanceof HTMLIFrameElement)) return;
        const id = el.closest<HTMLElement>("[data-panel-id]")?.dataset.panelId;
        if (id) actions.setFocus(id);
      }, 0);
    }
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, [actions]);

  const preset = state
    ? resolveLayout(state.layout, state.panels.length)
    : null;
  const mainId = state?.panels[0]?.id;

  const renderSlot = useCallback(
    (panel: PanelData) => (
      <PanelSlot
        panel={panel}
        // 포커스는 키보드 단축키(C·Delete)의 대상 패널을 정하는 상태일 뿐 테두리는 그리지 않는다. 모바일 세로 스택은 포커스 개념을 쓰지 않는다.
        focused={!isMobile && state?.focusedId === panel.id}
        canRemove={(state?.panels.length ?? 1) > 1}
        onFocus={() => actions.setFocus(panel.id)}
        onRequestAdd={() => openAddForPanel(panel.id)}
        onRemove={() => actions.removePanel(panel.id)}
        onToggleChat={() => toggleChat(panel.id)}
        live={panel.bjId ? liveById[panel.bjId.toLowerCase()] : undefined}
        occupiedIds={occupiedIds}
        onReplace={(bjId) => actions.assignToPanel(panel.id, bjId)}
        // 모바일 세로 스택은 메인 칸이 없으므로 데스크톱의 메인 배치에서만 노출한다.
        onPromote={
          !isMobile && preset?.hasMain && mainId && panel.id !== mainId
            ? () => actions.swapPanels(panel.id, mainId)
            : undefined
        }
      />
    ),
    [
      state,
      actions,
      openAddForPanel,
      isMobile,
      preset,
      mainId,
      toggleChat,
      liveById,
      occupiedIds,
    ],
  );

  if (!state) {
    return (
      <div className="text-muted-foreground flex flex-1 items-center justify-center text-sm">
        불러오는 중…
      </div>
    );
  }

  const filledCount = state.panels.filter((p) => p.bjId).length;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <MultiviewToolbar
        panelCount={state.panels.length}
        filledCount={filledCount}
        layout={state.layout}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarPref(!sidebarOpen)}
        onLayoutChange={actions.setLayout}
        onResetLayout={actions.reset}
        onAddPanel={openAddNew}
        getQuery={() => encodeQuery(state.panels, state.layout)}
        onLoadPreset={actions.loadQuery}
        onContact={CHANNEL_TALK_ENABLED ? openChannelTalk : undefined}
      />

      <HdAccessNotice />

      <div className="flex min-h-0 flex-1">
        {/* 좌측 라이브 사이드바 — 데스크톱 + 열림 상태에서만. 모바일은 추가 다이얼로그 사용. */}
        {!isMobile && sidebarOpen ? (
          <LiveSidebar
            onPick={handleSidebarPick}
            onClose={() => setSidebarPref(false)}
            renderLiveList={renderLiveList}
          />
        ) : null}

        <div
          className={cn(
            "min-h-0 flex-1 p-2",
            isResizing && "[&_iframe]:pointer-events-none",
          )}
        >
          {isMobile ? (
            <MobileStack
              panels={state.panels}
              onAddPanel={openAddNew}
              renderSlot={renderSlot}
            />
          ) : (
            <GridLayout
              panels={state.panels}
              layout={state.layout}
              sizes={state.sizes}
              renderSlot={renderSlot}
              onSizesChange={actions.setSizes}
              onResizingChange={setIsResizing}
            />
          )}
        </div>
      </div>

      <AddStreamDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onPick={handlePick}
        renderLiveList={renderLiveList}
      />
    </div>
  );
}
