/**
 * localStorage 한 키를 useSyncExternalStore 로 읽는 저장소. 같은 탭은 자체 이벤트로, 다른 탭은 storage 이벤트로 따라온다.
 * read 는 원문이 같으면 같은 참조를 돌려줘야 하므로(아니면 무한 렌더) 파싱 결과를 원문 기준으로 재사용한다.
 */
export const createLocalStore = <T>(
  key: string,
  parse: (raw: string | null) => T,
) => {
  const evt = `soop-moa:store:${key}`;
  let cachedRaw: string | null | undefined;
  let cached: T;

  const read = (): T => {
    const raw = localStorage.getItem(key);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cached = parse(raw);
    }
    return cached;
  };

  const write = (raw: string) => {
    localStorage.setItem(key, raw);
    window.dispatchEvent(new Event(evt));
  };

  const subscribe = (onChange: () => void) => {
    window.addEventListener(evt, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(evt, onChange);
      window.removeEventListener("storage", onChange);
    };
  };

  return { read, write, subscribe };
};
