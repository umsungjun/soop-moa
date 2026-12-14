// SOOP 방송 필터(앱 단위 차단 목록) 관리. 등록한 스트리머·카테고리·키워드는 이 앱의 broad/list 응답에서 빠진다.
// client_secret 이 필요해 서버 env 를 읽는다. 비밀 값은 출력하지 않는다.
//
//   node --env-file=.env.local scripts/soop-filter.mjs list   [streamer|category|keyword]
//   node --env-file=.env.local scripts/soop-filter.mjs add    streamer <bjId> "<사유>"
//   node --env-file=.env.local scripts/soop-filter.mjs remove keyword "<키워드>"

const BASE = "https://openapi.sooplive.com";
// type 마다 값을 담는 필드 이름이 다르다
const FIELD = { streamer: "black_id", category: "cate_no", keyword: "keyword" };

const [cmd, type = "streamer", value, reason] = process.argv.slice(2);
const clientId = process.env.NEXT_PUBLIC_SOOP_CLIENT_ID;
const clientSecret = process.env.SOOP_CLIENT_SECRET;

const fail = (msg) => {
  console.error(msg);
  process.exit(1);
};

if (!["list", "add", "remove"].includes(cmd) || !FIELD[type]) {
  fail(
    "사용: soop-filter.mjs <list|add|remove> <streamer|category|keyword> [값] [사유]",
  );
}
if (!clientId || !clientSecret) {
  fail(
    "NEXT_PUBLIC_SOOP_CLIENT_ID·SOOP_CLIENT_SECRET 가 없습니다. --env-file 로 env 파일을 넘겨 주세요.",
  );
}
if (cmd !== "list" && !value) fail(`${type} 값을 넘겨 주세요.`);
if (cmd === "add" && !reason)
  fail("등록 사유를 넘겨 주세요. SOOP 필수 값입니다.");
// SOOP 제약: 키워드는 20자, 이모지 불가
if (
  type === "keyword" &&
  value &&
  ([...value].length > 20 || /\p{Extended_Pictographic}/u.test(value))
) {
  fail("키워드는 20자 이하, 이모지 없이 넣어 주세요.");
}

const call = async () => {
  if (cmd === "list") {
    const query = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
    });
    return fetch(`${BASE}/filter/${type}?${query}`, {
      headers: { Accept: "*/*" },
    });
  }
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    [FIELD[type]]: value,
    ...(cmd === "add" ? { reason } : {}),
  });
  return fetch(`${BASE}/filter/${type}`, {
    method: cmd === "add" ? "POST" : "DELETE",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "*/*",
    },
    body,
  });
};

const res = await call();
const text = await res.text();
let json;
try {
  json = JSON.parse(text);
} catch {
  fail(`SOOP ${res.status}: ${text.slice(0, 200)}`);
}

if (cmd === "list" && Array.isArray(json.filter_list)) {
  // type 1: 이 앱이 등록, 2: SOOP가 등록(삭제 불가)
  console.table(
    json.filter_list.map((f) => ({
      값: f.black_id ?? f.cate_name ?? f.keyword,
      ...(f.cate_no ? { 번호: f.cate_no } : {}),
      등록: f.type === 2 ? "SOOP" : "이 앱",
      사유: f.reason,
    })),
  );
  console.log(`${json.filter_list.length}건`);
} else {
  console.log(`HTTP ${res.status}`, json);
  if (!res.ok || (typeof json.result === "number" && json.result < 0))
    process.exit(1);
}
