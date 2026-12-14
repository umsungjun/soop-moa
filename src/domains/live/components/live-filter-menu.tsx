"use client";

import { SlidersHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  setLiveFilter,
  useLiveFilters,
} from "@/domains/live/hooks/use-live-filters";

export default function LiveFilterMenu() {
  const { hideAdult, hideLocked } = useLiveFilters();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="방송 거르기"
        title="방송 거르기"
        className="bg-card ring-border text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 flex size-8 shrink-0 items-center justify-center rounded-lg ring-1 transition-colors outline-none focus-visible:ring-3"
      >
        <SlidersHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {/* GroupLabel(Base UI)은 Group 안에 있어야 한다 */}
        <DropdownMenuGroup>
          <DropdownMenuLabel>목록에서 숨기기</DropdownMenuLabel>
          <DropdownMenuCheckboxItem
            checked={hideAdult}
            onCheckedChange={(v) => setLiveFilter({ hideAdult: v })}
          >
            19세 방송
          </DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem
            checked={hideLocked}
            onCheckedChange={(v) => setLiveFilter({ hideLocked: v })}
          >
            비밀번호 방송
          </DropdownMenuCheckboxItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
