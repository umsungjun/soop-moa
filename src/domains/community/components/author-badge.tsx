import Image from "next/image";
import { BadgeCheck, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { AuthorRef } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/utils/format";
import { isOperator } from "../utils/operator";

interface AuthorBadgeProps {
  author: AuthorRef;
  createdAt: string;
  className?: string;
  /** 작성자가 지금 방송 중 */
  live?: boolean;
  /** LIVE를 멀티뷰 링크로 그린다. 카드 전체가 링크인 곳은 a를 겹칠 수 없어 끈다 */
  liveAsLink?: boolean;
}

const LIVE_CLASS =
  "bg-destructive inline-flex h-4 items-center gap-1 rounded-full px-1.5 text-[10px] font-semibold text-white";

/** 작성자 아바타(SOOP 프로필) + 닉 + 운영자 뱃지 + 상대시간. 글카드·상세·댓글에서 공용. */
export default function AuthorBadge({
  author,
  createdAt,
  className,
  live = false,
  liveAsLink = true,
}: AuthorBadgeProps) {
  const liveDot = (
    <>
      <span className="size-1.5 animate-pulse rounded-full bg-white" />
      LIVE
    </>
  );
  return (
    <div
      className={cn(
        "text-muted-foreground flex items-center gap-2 text-xs",
        className,
      )}
    >
      <span className="ring-border relative inline-flex size-5 shrink-0 overflow-hidden rounded-full ring-1">
        {author.profileImage ? (
          <Image
            src={author.profileImage}
            alt={author.nick}
            fill
            sizes="20px"
            className="object-cover"
          />
        ) : (
          <span className="bg-muted flex size-full items-center justify-center">
            <User className="size-3" />
          </span>
        )}
      </span>
      <span className="text-foreground/80 font-medium">{author.nick}</span>
      {isOperator(author.userId) ? (
        <Badge className="h-4 gap-0.5 px-1.5 text-[10px] has-data-[icon=inline-start]:pl-1">
          <BadgeCheck data-icon="inline-start" />
          운영자
        </Badge>
      ) : null}
      {live ? (
        liveAsLink ? (
          <a
            href={`/multiview?v=${encodeURIComponent(author.userId)}`}
            title="멀티뷰로 보기"
            className={cn(LIVE_CLASS, "hover:bg-destructive/85")}
          >
            {liveDot}
          </a>
        ) : (
          <span className={LIVE_CLASS}>{liveDot}</span>
        )
      ) : null}
      <span aria-hidden>·</span>
      <span>{formatRelativeTime(createdAt)}</span>
    </div>
  );
}
