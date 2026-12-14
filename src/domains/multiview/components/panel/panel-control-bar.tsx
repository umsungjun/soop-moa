"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Maximize2,
  MessageSquare,
  MessageSquareOff,
  MessageSquareShare,
  RefreshCw,
  Star,
  X,
} from "lucide-react";
import type { PanelOptions } from "@/domains/multiview/types";
import type { LiveStatus } from "@/lib/soop/types";
import { cn } from "@/lib/utils";
import { formatRelativeTime, formatViewerCount } from "@/utils/format";

interface PanelControlBarProps {
  options: PanelOptions;
  onToggleChat: () => void;
  onReload: () => void;
  onRemove: () => void;
  /** 메인 칸으로 올리기. 메인이 있는 배치의 메인 외 패널에만 넘어온다. */
  onPromote?: () => void;
  /** 모바일 임베드는 채팅이 없어 토글 대신 이 SOOP 방송 페이지로 연결한다. */
  chatUrl?: string;
  /** 컨트롤 아래에 한 줄로 보여 줄 방송 정보 */
  live?: LiveStatus;
  /** 다시보기 칸은 BJ를 몰라 별표를 그리지 않는다 */
  favorite?: boolean;
  onToggleFavorite?: () => void;
}

// 버튼을 키워 터치/클릭하기 쉽게 한다(size-9 + svg size-5).
const CTRL_CLASS =
  "flex size-9 items-center justify-center rounded-md text-white/90 transition-colors hover:bg-white/20 [&_svg]:size-5";

function CtrlLink({
  label,
  href,
  children,
}: {
  label: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      aria-label={label}
      title={label}
      onClick={(e) => e.stopPropagation()}
      className={CTRL_CLASS}
    >
      {children}
    </a>
  );
}

function CtrlButton({
  label,
  onClick,
  active,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        CTRL_CLASS,
        active && "text-primary",
        danger && "hover:bg-destructive/80 hover:text-white",
      )}
    >
      {children}
    </button>
  );
}

export function PanelControlBar({
  options,
  onToggleChat,
  onReload,
  onRemove,
  onPromote,
  chatUrl,
  live,
  favorite,
  onToggleFavorite,
}: PanelControlBarProps) {
  // 컨트롤 접기 상태 — SOOP 플레이어를 가리지 않도록 작은 핸들로 접을 수 있다.
  const [collapsed, setCollapsed] = useState(false);

  // 마우스가 있으면 hover/focus 때만, 터치 기기는 항상 표시한다. 폭(md) 기준이면 hover가 없는 768px 이상 태블릿에서 컨트롤이 보이지 않는다.
  const reveal =
    "opacity-100 transition-opacity duration-200 pointer-fine:opacity-0 pointer-fine:group-hover/panel:opacity-100 pointer-fine:group-focus-within/panel:opacity-100";

  return (
    // 컨트롤 클러스터 — 상단 중앙 pill. SOOP 자체 컨트롤(주로 우상단)과 분리된다. 방송 정보 줄이 패널 폭을 다 쓰도록 바깥은 좌우로 펼치고 클릭은 통과시킨다.
    <div
      className={cn(
        "pointer-events-none absolute inset-x-2 top-2 z-10 flex flex-col items-center gap-1",
        reveal,
      )}
    >
      <div className="pointer-events-auto flex items-center gap-1 rounded-lg bg-black/55 p-1.5 backdrop-blur-sm">
        {collapsed ? (
          <CtrlButton label="컨트롤 펼치기" onClick={() => setCollapsed(false)}>
            <ChevronDown />
          </CtrlButton>
        ) : (
          <>
            {onPromote ? (
              <CtrlButton label="메인 화면으로" onClick={onPromote}>
                <Maximize2 />
              </CtrlButton>
            ) : null}
            {chatUrl ? (
              <CtrlLink label="SOOP에서 채팅하기" href={chatUrl}>
                <MessageSquareShare />
              </CtrlLink>
            ) : (
              <CtrlButton
                label={options.chat ? "채팅 숨기기" : "채팅 보기"}
                onClick={onToggleChat}
                active={options.chat}
              >
                {options.chat ? <MessageSquare /> : <MessageSquareOff />}
              </CtrlButton>
            )}
            {onToggleFavorite ? (
              <CtrlButton
                label={favorite ? "즐겨찾기에서 빼기" : "즐겨찾기에 담기"}
                onClick={onToggleFavorite}
              >
                <Star
                  className={cn(favorite && "fill-yellow-400 text-yellow-400")}
                />
              </CtrlButton>
            ) : null}
            <CtrlButton label="새로고침" onClick={onReload}>
              <RefreshCw />
            </CtrlButton>
            <CtrlButton label="패널 닫기" onClick={onRemove} danger>
              <X />
            </CtrlButton>
            <CtrlButton label="컨트롤 접기" onClick={() => setCollapsed(true)}>
              <ChevronUp />
            </CtrlButton>
          </>
        )}
      </div>
      {/* 터치 기기는 컨트롤이 늘 떠 있어 정보 줄까지 얹으면 화면을 너무 가린다 */}
      {live && !collapsed ? (
        <p className="hidden max-w-full items-center gap-1 rounded-md bg-black/55 px-2 py-1 text-xs text-white/90 backdrop-blur-sm pointer-fine:flex">
          <span className="truncate">{live.title}</span>
          <span className="shrink-0 text-white/65">
            · {formatViewerCount(live.viewerCount)}명
            {live.startedAt
              ? ` · ${formatRelativeTime(live.startedAt)} 시작`
              : null}
          </span>
        </p>
      ) : null}
    </div>
  );
}
