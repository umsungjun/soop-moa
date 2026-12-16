"use client";

import { useMemo } from "react";
import { toLiveStatusKey, useLiveStatus } from "@/hooks/use-live-status";
import { LIVE_STATUS_MAX_IDS } from "@/lib/soop/endpoints";
import { DELETED_AUTHOR } from "@/lib/supabase/types";

const EMPTY = new Set<string>();

/** 화면의 작성자 중 방송 중인 SOOP id(소문자). 작성자마다가 아니라 목록 하나에 요청 하나로 묻는다. */
export const useLiveAuthors = (userIds: string[]): Set<string> => {
  // 무한스크롤로 작성자가 늘어도 한 번에 묻는 수를 넘지 않게 먼저 나온(최신) 작성자만 본다
  const key = toLiveStatusKey(
    [
      ...new Set(
        userIds
          .filter((id) => id !== DELETED_AUTHOR.userId)
          .map((id) => id.toLowerCase()),
      ),
    ].slice(0, LIVE_STATUS_MAX_IDS),
  );
  const { data } = useLiveStatus(key);
  return useMemo(
    () => (data ? new Set(Object.keys(data.live)) : EMPTY),
    [data],
  );
};
