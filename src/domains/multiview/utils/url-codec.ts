import { nanoid } from "nanoid";
import { DEFAULT_PANEL_OPTIONS, MAX_PANELS } from "../constants";
import type { LayoutId, Panel } from "../types";
import { DEFAULT_LAYOUT, isLayoutId } from "./layouts";
import { isValidStreamKey } from "./stream-key";

const EMPTY = "_";

/** Panels → { v, o } query params. */
function encodePanels(panels: Panel[]): { v: string; o: string } {
  const v = panels.map((p) => (p.bjId ? p.bjId : EMPTY)).join("|");
  const o = panels
    .map((p) => `m${p.options.muted ? 1 : 0}c${p.options.chat ? 1 : 0}`)
    .join("|");
  return { v, o };
}

export function newPanel(bjId: string | null): Panel {
  return {
    id: nanoid(6),
    bjId,
    options: { ...DEFAULT_PANEL_OPTIONS },
  };
}

/** Query params → Panels. Returns null when there is nothing to restore. */
export function decodePanels(
  v: string | null,
  o: string | null,
): Panel[] | null {
  if (!v) return null;

  const ids = v.split("|").slice(0, MAX_PANELS);
  const opts = (o ?? "").split("|");

  const panels: Panel[] = ids.map((raw, i) => {
    const bjId = raw !== EMPTY && isValidStreamKey(raw) ? raw : null;
    const optRaw = opts[i] ?? "";
    // 기본은 음소거 해제. 명시적으로 m1이 있을 때만 음소거(공유 URL 호환 유지).
    const muted = optRaw.includes("m1");
    // 채팅은 c1/c0가 명시된 공유 URL이면 그 값을 따르고, 옵션이 없는 링크(라이브 카드의 ?v=만 있는 경우)는 기본값을 쓴다.
    const chat = optRaw.includes("c1")
      ? true
      : optRaw.includes("c0")
        ? false
        : DEFAULT_PANEL_OPTIONS.chat;
    return { id: nanoid(6), bjId, options: { muted, chat } };
  });

  return panels.length > 0 ? panels : null;
}

/** 배치는 l 파라미터에 담는다. 기본(grid)은 생략해 기존 공유 링크와 같은 주소를 유지한다. */
const encodeLayout = (layout: LayoutId): string | null =>
  layout === DEFAULT_LAYOUT ? null : layout;

export const decodeLayout = (raw: string | null): LayoutId =>
  isLayoutId(raw) ? raw : DEFAULT_LAYOUT;

/** 패널·배치를 주소 쿼리(v·o·l)로. 공유 링크와 저장한 구성이 같은 형식을 쓴다 */
export const encodeQuery = (panels: Panel[], layout: LayoutId): string => {
  const params = new URLSearchParams(encodePanels(panels));
  const l = encodeLayout(layout);
  if (l) params.set("l", l);
  return params.toString();
};
