import { SOOP_VOD_BASE } from "./endpoints";

// sooplive.com·co.kr 과 예전 afreecatv.com 다시보기 주소의 /player/{번호}
const VOD_URL_RE =
  /vod\.(?:sooplive\.(?:com|co\.kr)|afreecatv\.com)\/player\/(\d{1,12})/i;

/** 다시보기 주소에서 번호를 뽑는다. 아니면 null. */
export const parseVodId = (input: string): string | null =>
  input.match(VOD_URL_RE)?.[1] ?? null;

interface VodEmbedParams {
  autoPlay: boolean;
  muted: boolean;
  chat: boolean;
}

/**
 * 다시보기 임베드 주소. oEmbed(oembed/oembedinfo)가 2026-12-14 실측 모든 호스트에서 404라 그 응답 html 대신 같은 플레이어 주소를 직접 만든다.
 * 매개변수 이름은 라이브 임베드와 같고, 제목·채팅 다시보기는 플레이어가 스스로 그린다.
 */
export const buildVodEmbedSrc = (
  vodId: string,
  { autoPlay, muted, chat }: VodEmbedParams,
): string => {
  const query = new URLSearchParams({
    autoPlay: String(autoPlay),
    mutePlay: String(muted),
    showChat: String(chat),
  });
  return `${SOOP_VOD_BASE}/player/${vodId}/embed?${query.toString()}`;
};

export const buildVodWatchUrl = (vodId: string): string =>
  `${SOOP_VOD_BASE}/player/${vodId}`;
