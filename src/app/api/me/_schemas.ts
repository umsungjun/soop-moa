import { z } from "zod";
import { isValidStreamKey } from "@/domains/multiview/utils/stream-key";
import { isValidBjId } from "@/domains/multiview/utils/validate-bj-id";
import { LIVE_STATUS_MAX_IDS } from "@/lib/soop/endpoints";

// 구성·즐겨찾기 동기화 요청 검증. 길이 상한은 0003_sync.sql 의 CHECK 와 같다.

/** 멀티뷰 주소 쿼리(v·o·l). v 에 담긴 칸이 모두 비어 있거나 형식이 틀리면 받지 않는다 */
const codecSchema = z
  .string()
  .max(500, "구성이 너무 깁니다.")
  .refine((codec) => {
    const v = new URLSearchParams(codec).get("v");
    if (!v) return false;
    const keys = v.split("|").filter((k) => k !== "_");
    return keys.length > 0 && keys.every(isValidStreamKey);
  }, "저장할 방송이 없습니다.");

export const createPresetSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "이름을 입력해 주세요.")
    .max(30, "이름은 30자 이내여야 합니다."),
  codec: codecSchema,
});

const bjIdSchema = z
  .string()
  .refine(isValidBjId)
  .transform((id) => id.toLowerCase());

export const favoriteChangesSchema = z.object({
  add: z
    .array(
      z.object({
        bjId: bjIdSchema,
        bjNick: z.string().trim().min(1).max(50),
      }),
    )
    .max(LIVE_STATUS_MAX_IDS)
    .default([]),
  remove: z.array(bjIdSchema).max(LIVE_STATUS_MAX_IDS).default([]),
});
