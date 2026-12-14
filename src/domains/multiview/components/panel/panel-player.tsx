"use client";

import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import type { PanelOptions } from "@/domains/multiview/types";
import {
  buildEmbedSrc,
  buildWatchUrl,
} from "@/domains/multiview/utils/embed-url";
import { vodIdFromKey } from "@/domains/multiview/utils/stream-key";
import { buildVodEmbedSrc, buildVodWatchUrl } from "@/lib/soop/vod";

interface PanelPlayerProps {
  /** BJ id 또는 다시보기 키 */
  bjId: string;
  options: PanelOptions;
  reloadNonce: number;
}

export function PanelPlayer({ bjId, options, reloadNonce }: PanelPlayerProps) {
  const [failed, setFailed] = useState(false);

  const vodId = vodIdFromKey(bjId);
  const src = useMemo(
    () =>
      vodId
        ? buildVodEmbedSrc(vodId, {
            autoPlay: true,
            muted: options.muted,
            chat: options.chat,
          })
        : buildEmbedSrc({
            bjId,
            muted: options.muted,
            chat: options.chat,
          }),
    [vodId, bjId, options.muted, options.chat],
  );
  const watchUrl = vodId ? buildVodWatchUrl(vodId) : buildWatchUrl(bjId);

  // bjId 또는 명시적 새로고침(reloadNonce)일 때만 iframe을 재마운트한다.
  // chat을 key에서 빼서 포커스/리사이즈 등 옵션과 무관한 리렌더에선 재마운트되지 않게 한다.
  const iframeKey = `${bjId}-${reloadNonce}`;

  return (
    <div className="relative size-full bg-black">
      <iframe
        key={iframeKey}
        src={src}
        title={vodId ? `SOOP VOD - ${vodId}` : `SOOP live - ${bjId}`}
        className="size-full border-0"
        // fullscreen은 allow에 있다. allowFullScreen을 같이 두면 크롬이 중복 경고를 낸다.
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen; local-network-access"
        referrerPolicy="strict-origin-when-cross-origin"
        onError={() => setFailed(true)}
      />

      {failed ? (
        <div className="bg-background/90 text-foreground absolute inset-0 flex flex-col items-center justify-center gap-3 text-center text-sm">
          <p className="text-muted-foreground">재생할 수 없는 방송입니다.</p>
          <a
            href={watchUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="text-primary inline-flex items-center gap-1 underline underline-offset-2"
          >
            <ExternalLink className="size-3.5" />
            SOOP에서 보기
          </a>
        </div>
      ) : null}
    </div>
  );
}
