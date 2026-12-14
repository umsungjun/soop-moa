import { buildVodEmbedSrc, parseVodId } from "@/lib/soop/vod";
import { splitLinks } from "../utils/linkify";

interface VodEmbedsProps {
  text: string;
  /** 플레이어는 무거워서 글은 2개, 댓글은 1개까지만 펼친다 */
  max: number;
}

/** 본문에 든 SOOP 다시보기 주소를 본문 아래에 플레이어로 펼친다. 본문 문단(p) 안에는 div를 둘 수 없어 형제로 그린다. */
export default function VodEmbeds({ text, max }: VodEmbedsProps) {
  const ids = [
    ...new Set(
      splitLinks(text).flatMap((seg) => {
        if (seg.type !== "link") return [];
        const id = parseVodId(seg.value);
        return id ? [id] : [];
      }),
    ),
  ].slice(0, max);
  if (ids.length === 0) return null;

  return (
    <div className="mt-3 flex flex-col gap-3">
      {ids.map((id) => (
        <div
          key={id}
          className="ring-border aspect-video w-full max-w-2xl overflow-hidden rounded-lg bg-black ring-1"
        >
          <iframe
            src={buildVodEmbedSrc(id, {
              autoPlay: false,
              muted: false,
              chat: false,
            })}
            title={`SOOP 다시보기 ${id}`}
            loading="lazy"
            className="size-full border-0"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      ))}
    </div>
  );
}
