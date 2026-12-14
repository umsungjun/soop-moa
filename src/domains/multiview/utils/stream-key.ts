import { parseVodId } from "@/lib/soop/vod";
import { isValidBjId, parseBjId } from "./validate-bj-id";

// 칸의 bjId 자리에 다시보기를 담는 키. BJ id에는 '-'가 없어 겹치지 않고, 중복 검사·URL 코덱·저장이 그대로 통한다
const VOD_PREFIX = "vod-";

export const toVodKey = (vodId: string) => `${VOD_PREFIX}${vodId}`;

/** 다시보기 칸이면 VOD 번호, 라이브 칸이면 null */
export const vodIdFromKey = (key: string): string | null => {
  if (!key.startsWith(VOD_PREFIX)) return null;
  const id = key.slice(VOD_PREFIX.length);
  return /^\d{1,12}$/.test(id) ? id : null;
};

export const isValidStreamKey = (key: string): boolean =>
  isValidBjId(key) || vodIdFromKey(key) !== null;

/** 칸 추가 입력. 다시보기 주소를 먼저 본다. parseBjId는 vod.sooplive.com/player/… 에서 "player"를 BJ id로 잡는다 */
export const parseStreamInput = (input: string): string | null => {
  const vodId = parseVodId(input);
  return vodId ? toVodKey(vodId) : parseBjId(input);
};
