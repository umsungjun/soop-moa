# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 코드 주석은 한국어로

이 저장소의 코드 주석은 **한국어로** 작성합니다 — 파일 상단 설명, JSDoc, 인라인 주석 모두 해당합니다. 식별자(변수·함수·타입 이름)와 로그 메시지는 영어를 그대로 둡니다.

## Next.js 16 주의

This repo runs **Next.js 16** (App Router, React 19). APIs and conventions differ from older Next.js — read the relevant guide in `node_modules/next/dist/docs/` before reaching for framework APIs, and heed deprecation notices.

## Commands

```bash
pnpm dev              # 개발 서버 (localhost:3000)
pnpm build            # 프로덕션 빌드
pnpm start            # 빌드 결과 실행
pnpm lint             # ESLint (eslint-config-next)
pnpm format           # Prettier 포맷 + import 정렬
npx tsc --noEmit      # 타입 체크 (별도 test 러너 없음)
```

- Package manager is **pnpm** (`pnpm-lock.yaml`). No test runner is configured — use `tsc --noEmit` + `pnpm lint` to validate.
- Node.js는 `package.json`의 `engines.node`를 **24.x**로 고정한다. Vercel은 이 값을 프로젝트 설정보다 우선해 빌드·함수를 24.x 최신 패치로 돌린다. 로컬도 Node 보안 릴리스가 나오면 같은 24.x 최신 패치로 올린다.
- Path alias: `@/*` → `src/*`.

## Architecture

**SOOP 모아** — SOOP(아프리카TV) 라이브 방송 여러 개를 한 화면에서 동시에 보는 멀티뷰 도구. 공식 SOOP 임베드 플레이어 + Open API 기반의 비공식 팬 메이드 서비스.

### Domain-based structure

Feature code lives under `src/domains/{auth,community,live,multiview}`, each self-contained with its own `components/ hooks/ utils/ types.ts`. Cross-cutting code lives in `src/lib` (server clients, session, env), `src/components` (`layout/` + shadcn `ui/` primitives), `src/config/site.ts`, `src/hooks`, `src/utils`. Keep feature logic inside its domain; promote to `lib`/`components` only once it is genuinely shared.

### Server boundary & SOOP API

- `src/lib/soop/client.ts` is the **only** place that talks to the SOOP API and is `import "server-only"`. It wraps OAuth (authorization_code + refresh), broadcast list, category list, and authenticated station info, normalizing raw SOOP fields (`SoopBroadcast` → `LiveBroadcast`). 라우트 밖 클라이언트 fetch는 `src/utils/broad-list.ts`의 `fetchBroadListPage`를 공용으로 쓴다. UI never calls SOOP directly — it goes through `src/app/api/soop/*` route handlers.
- `src/lib/env.ts` validates env with zod. `getServerEnv()` **throws if called on the client** — a guard against leaking `SOOP_CLIENT_SECRET` / `IRON_SESSION_PASSWORD` into the bundle. `NEXT_PUBLIC_*` vars are referenced statically so Next inlines them.
- Required env: `SOOP_CLIENT_SECRET`, `IRON_SESSION_PASSWORD` (≥32 chars), `NEXT_PUBLIC_SOOP_CLIENT_ID`, `NEXT_PUBLIC_SOOP_REDIRECT_URI`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (server-only). Optional: `NEXT_PUBLIC_SUPABASE_ANON_KEY` (MVP 미사용), `CRON_SECRET` (heartbeat), `NEXT_PUBLIC_CHANNEL_PLUGIN_KEY` (채널톡). 선택 키가 비어 있으면 해당 기능은 아무것도 렌더·로드하지 않는다.

### Auth (iron-session, OAuth)

- Route handlers under `src/app/api/auth/{login,callback,refresh,logout,session}` drive the SOOP OAuth flow. Tokens are stored in an **encrypted iron-session cookie** (`src/lib/session/`) and never sent to the client.
- `getValidAccessToken()` (`session/helpers.ts`) returns a fresh token, auto-refreshing ~60s before expiry with in-flight dedup so concurrent requests share one refresh.
- The client learns auth state only via SWR: `useSession()` → `GET /api/auth/session` → `{ authenticated, user }`.
- **SOOP 스코프**: 로그인은 Consent 스코프 두 개를 쓴다(2026-12-19 승인, 앱 "모아멀티뷰"). `user_stationinfo`(`/user/stationinfo`)로 닉네임·프로필 이미지를, `validate_live_status`(`/validate/live/status`, `getMyLiveStatus`)로 본인 방송 상태를 받는다. 두 응답 모두 SOOP 아이디가 없다. 방송 여부 체크는 문서 예시와 달리 2026-12-19 실측 `data`가 `broad_no`·`status`뿐이었다. 그래서 아이디는 콜백이 프로필 이미지 주소(`bjIdFromProfileImage`)에서 뽑고, 기본 이미지 계정은 글을 쓸 수 없다. 방송 여부 체크는 토큰 주인만 조회되므로 다른 채널의 방송 상태에는 쓰지 않는다. 스코프가 없으면 403 `not allowed to access this API`이고 콜백은 `scope_denied`로 돌려보낸다. `station_name`은 SOOP가 2026-10-20 응답에서 뺐다.
- **로그인 일시 중단**: `domains/auth/constants.ts`의 `LOGIN_PAUSED`가 켜져 있으면 `LoginButton`이 SOOP로 보내지 않고 안내 토스트만 띄운다. 2026-12 초 스코프 문제로 켰다가 2026-12-19 승인 후 껐다. 막아 둔 동안에도 `/api/auth/login`을 직접 열면 로그인을 시험할 수 있다.
- 콜백 실패는 `/?auth_error=<사유>`로 돌아오고, 랜딩의 `AuthErrorToast`가 사유별 토스트를 띄운 뒤 주소에서 뗀다.
- **연동 해제** `POST /api/auth/unlink`(`/me`의 `UnlinkButton`): `unlinkProfile`이 글·댓글·보낸 알림의 작성자를 `DELETED_AUTHOR`(`deleted-user`, "탈퇴한 사용자")로 바꾼 뒤 프로필을 지운다. 좋아요·싫어요와 받은 알림은 FK cascade로 함께 지워지고, 마지막에 세션 쿠키를 지운다. `author_id`가 on delete restrict라 자리 프로필을 먼저 upsert한다. 이 작성자는 방송국 링크·LIVE 조회에서 뺀다.
- **개인정보처리방침** `/privacy`: SOOP 스코프 심사에 내는 주소다. 수집 항목(세션 쿠키·Supabase 테이블·Clarity·채널톡)이 바뀌면 본문과 시행일을 함께 고친다.

### Community board (Supabase)

- 텍스트 전용 게시판 (`/community`, `/community/[postId]`, `/community/write`). 로그인 사용자만 글·댓글·대댓글(1단계)·좋아요/싫어요가 가능하고 읽기는 공개. 본인 글·댓글은 soft delete.
- **첫 영속 저장소** — Supabase Postgres. `src/lib/supabase/client.ts`가 **service_role 키를 쥔 유일한 서버 전용(`import "server-only"`) 클라이언트**이고, 데이터 접근은 `src/lib/supabase/queries.ts`에 모은다. UI는 Supabase를 직접 호출하지 않고 `src/app/api/community/*`·`src/app/api/me/*` 라우트 핸들러를 거친다(SOOP API와 동일한 경계 패턴). 라우트 공용 `requireAuthor`·`getAuthor`·`errorResponse`는 `src/app/api/_helpers.ts`에 있다.
- **인증/권한** — 앱은 iron-session으로 인증하고 Supabase Auth는 쓰지 않는다. 라우트 핸들러가 `getSession()` + `isAuthenticated()`로 로그인·소유권을 강제한다(작성자 키 = `session.user.userId` = SOOP BJ id). service_role는 RLS를 우회하며, 모든 테이블은 **RLS 활성 + 정책 0개**로 잠가 anon 키를 무력화한다.
- **테이블** (`supabase/migrations/0001_community.sql`을 Supabase SQL 에디터에서 실행): `profiles`(작성자, 쓰기 시 upsert), `posts`(좋아요/싫어요/댓글 카운트는 트리거로 동기화), `comments`(self-FK `parent_id` + 트리거로 1단계 대댓글 제한), `reactions`(다형성 `target_type`/`target_id`, 사용자당 1표 unique·토글).
- **알림** (`supabase/migrations/0002_notifications.sql`, 0001 다음에 실행): `notifications` 테이블은 comments INSERT 트리거가 채운다. 내 글에 댓글 → `comment`, 내 댓글에 답글 → `reply`, 원댓글 작성자가 곧 글쓴이면 `reply` 하나만, 자기 글·댓글엔 알리지 않음. 댓글·글을 soft delete하면 트리거가 그 알림도 지운다. 앱은 `GET/PATCH /api/community/notifications`로 읽기·읽음 처리만 한다.
- **작성자 LIVE**: 작성자(SOOP id)가 방송 중이면 `AuthorBadge`가 닉 옆에 LIVE를 붙이고 `/multiview?v=`로 잇는다. 글 상세는 서버에서 `isBjLive`(`lib/soop/live-index.ts`)로, 목록·댓글은 `useLiveAuthors`가 화면의 작성자를 모아 live-status 한 번으로 묻는다(최대 50명). 카드 전체가 링크인 글 목록은 a를 겹칠 수 없어 `liveAsLink={false}`로 표시만 한다.
- **운영자 뱃지**: `domains/community/utils/operator.ts`의 SOOP id 목록에 든 작성자는 `AuthorBadge`가 닉 옆에 "운영자"를 붙인다(글 카드·상세·댓글 공통). 닉은 누구나 같게 지을 수 있으므로 id로만 판별한다.
- **고정 글**: 관리 화면이 없어 `domains/community/utils/pinned.ts`의 `PINNED_POST_IDS`에 글 id를 적고 배포한다. 목록 페이지가 `listPostsByIds`로 따로 받아 맨 위에 "고정" 표시와 함께 그리고, 아래 최신순 목록에서는 같은 글을 뺀다. 삭제된 글과 형식이 틀린 id는 조용히 건너뛴다.
- **다시보기 펼침**: 본문에 SOOP 다시보기 주소가 있으면 `VodEmbeds`가 본문 아래에 플레이어를 펼친다(글 2개·댓글 1개, `loading="lazy"`). 본문 `<p>` 안에는 `<div>`를 둘 수 없어 형제로 그린다.
- **본문 링크**: 글·댓글 본문은 `LinkifiedText`가 http(s) 주소만 새 탭 링크(`rel="ugc nofollow"`)로 바꿔 그린다. `splitLinks`가 텍스트·링크 조각으로 나눠 React가 이스케이프하게 두므로 `dangerouslySetInnerHTML`로 바꾸지 않는다.
- 헤더 종(`domains/community/components/notification-bell.tsx`)은 SOOP id가 식별된 로그인 사용자에게만 보이고, Realtime 대신 SWR 60초 폴링 + 탭 복귀 갱신을 쓴다. 알림 링크는 `/community/{postId}#comment-{commentId}`이며, 댓글이 클라이언트에서 늦게 그려지므로 `comment-section.tsx`가 로드 후 해당 댓글로 스크롤·강조한다.
- **구성·즐겨찾기 동기화** (`supabase/migrations/0003_sync.sql`, 0002 다음에 실행): `multiview_presets`(구성, `codec`은 멀티뷰 주소 쿼리 `v·o·l` 그대로)와 `favorites`(사용자·BJ 복합 키). 둘 다 profiles FK cascade라 연동 해제 때 함께 지워진다. 상한(구성 20개, 즐겨찾기 50명)은 `queries.ts`가 지킨다. 라우트는 `GET/POST /api/me/presets`, `DELETE /api/me/presets/[id]`, `PATCH /api/me/favorites`(빈 변경이면 목록 조회).
- **무료 티어 주의** — 7일 미활동 시 프로젝트 자동 일시정지. `vercel.json` Cron이 매일 `/api/community/heartbeat`(`CRON_SECRET` 보호)를 호출해 회피한다.
- 데이터 페칭: 목록은 TanStack Query 무한스크롤(keyset 커서, 서버에서 첫 페이지 프리페치), 상세 댓글·세션은 SWR. 새 UI 프리미티브 `src/components/ui/textarea.tsx` 추가.

### Multiview (the signature feature)

- All client state lives in `useMultiviewState()` (`domains/multiview/hooks`). State = `panels[]` (1..`MAX_PANELS` = 4, index 0 = 메인 칸) + `layout` (배치 계열) + per-track resize `sizes` + `focusedId` + `globalMuted`.
- **Persistence & sharing**: on mount, hydrate in priority order **URL (`?v=&o=&l=`) → localStorage → default**; on change, persist debounced to both the URL (`history.replaceState`, 300ms) and localStorage (800ms).
- **URL codec** (`utils/url-codec.ts`): `v` = pipe-joined bjIds (`_` marks an empty slot), `o` = per-panel options `m{0|1}c{0|1}`, `l` = 배치 계열(기본 `grid`는 생략해 기존 링크와 같은 주소). This is what makes a layout shareable by a single link.
- **배치 프리셋** (`utils/layouts.ts`): 계열 `grid`·`main-top`·`main-left`·`columns` × 패널 수(1~4)마다 트랙 분율과 셀 좌표를 선언한다. 분할선은 셀 좌표에서 자동 계산(경계를 가로지르는 셀이 없는 구간에만)하고, 그 패널 수에 정의가 없는 계열은 `grid`로 그린다. 고른 계열은 패널 수가 바뀌어도 유지된다. 새 배치는 이 파일에 프리셋 하나만 더하면 그리드·분할선·툴바 아이콘(`layout-picker.tsx`)이 모두 따라온다.
- `sizes`는 현재 배치의 트랙 수와 길이가 같을 때만 쓰이고(`resolveTracks`), 패널 수나 배치가 바뀌면 초기화된다.
- **DOM 순서 불변**: 그리드·모바일 스택 모두 `stableOrder()`(패널 id 순)로 렌더하고 위치는 grid 좌표·CSS `order`로만 바꾼다. iframe은 DOM에서 옮겨지는 순간 다시 로드되므로, 패널 배열 순서가 바뀌는 동작(메인으로 올리기 `swapPanels`, 단축키 M)에서 방송이 끊기지 않게 하는 장치다. `panels.map`으로 직접 렌더하도록 되돌리면 이 보장이 깨진다.
- Each panel renders a SOOP embed iframe built by `utils/embed-url.ts`.
- **내 구성**: 툴바의 `PresetDialog`가 지금 상태를 `encodeQuery`(공유 주소와 같은 쿼리)로 저장하고, 불러오면 `loadQuery`가 상태를 통째로 바꾼다. 칸 id가 새로 생겨 모든 방송이 다시 로드된다. 목록은 대화상자를 열 때만 받는다.
- **다시보기 칸**: 패널의 `bjId` 자리에 `vod-<번호>` 키를 담는다(`utils/stream-key.ts`). BJ id에는 `-`가 없어 겹치지 않고, 중복 검사·URL 코덱(`v`)·localStorage·추가/교체 콜백이 문자열 그대로 통한다. 라이브 전용 기능(방송 정보·이탈 감지·별표)은 `vodIdFromKey`로 걸러 낸다. 칸 추가 입력은 `parseStreamInput`이 다시보기 주소를 먼저 본다(`parseBjId`는 `vod.sooplive.com/player/…`에서 "player"를 BJ id로 잡는다).
- 다시보기 임베드 주소는 `lib/soop/vod.ts`가 직접 만든다. SOOP `oembed/oembedinfo`는 2026-12-14 실측 모든 호스트에서 404였다.
- **칸 방송 정보·이탈 감지**: `usePanelLiveStatus`가 공용 `useLiveStatus`(`src/hooks/use-live-status.ts`)로 패널 BJ들을 `GET /api/soop/live-status?ids=`에 1분마다 묻는다. 서버는 `lib/soop/live-index.ts`의 `getLiveIndex()`(`unstable_cache` 120초)로 `broad/list` 전 페이지(2026-12 기준 31쪽, 1,800건 안팎)를 모아 bjId 색인을 만든다. SOOP에 BJ id로 방송을 묻는 API가 없어서다. 모으는 사이 페이지 경계에서 한 번 빠질 수 있어 서로 다른 스냅샷(`updatedAt`)에서 두 번 연달아 없을 때만 "목록에 없음" 안내와 같은 카테고리 인기 방송 3개를 띄운다. `/me`의 LIVE 배지도 이 색인을 쓴다. 색인에는 썸네일·프로필 주소를 빼고 담고, 라우트가 bjId·broadNo로 다시 붙인다(`withImages`, 2026-12-14 1,844건 전부 같은 규칙).
- **채팅은 iframe 안의 상태**: SOOP 채팅창의 X로 닫아도 부모에 알리지 않아(`postMessage`는 `showChatNotice`뿐) 패널의 채팅 옵션과 어긋날 수 있다. 끌 때 토스트로 "한 번 더 누르면 열린다"를 안내한다. 또 SOOP는 UA로 모바일 임베드를 고르는데 모바일 임베드엔 채팅이 없어 `showChat`이 무시된다. 모바일 UA(`isSoopMobileUA`)에선 채팅 토글 대신 SOOP 방송 페이지 링크를 보여 준다. 폭 기준 `isMobile`(767px)과 판별 기준이 다르다.

### Favorites

- localStorage(`soop-moa:favorites:v1`)가 원본이다. `src/hooks/use-favorites.ts`의 `useFavorites`와 `toggleFavorite`이 유일한 입구다. localStorage 값을 화면에 묶을 때는 `src/utils/local-store.ts`의 `createLocalStore`(useSyncExternalStore용 read·write·subscribe, 다른 탭도 따라옴)를 쓴다. 꺼진 BJ는 닉을 알 수 없어 담을 때의 닉을 함께 저장한다. 상한은 `LIVE_STATUS_MAX_IDS`(50)라 즐겨찾기 전체를 live-status 한 번으로 묻는다.
- **로그인 동기화**: 루트 레이아웃의 `FavoritesSync`가 로그인 직후·로컬 변경(1초 디바운스)·탭 복귀(60초 간격)에 `syncFavorites`를 부른다. 실패하면 60초 동안 로컬 변경으로는 다시 묻지 않는다(다른 탭의 localStorage 변경도 계기다). 3-way 병합이다. 마지막으로 서버와 맞춘 아이디 목록(`soop-moa:favorites:base:<userId>`)과 비교해 이 기기에서 더하고 뺀 것만 `PATCH`로 보내고, 돌아온 전체 목록으로 로컬을 바꾼다. base가 없으면 로컬 전부를 더한다. 연동 해제 때 `clearFavoritesSyncBase`로 base를 지우지 않으면 다시 로그인할 때 빈 서버 목록이 로컬을 지운다.
- 별표: 라이브 카드(`LiveGrid`가 한 번 읽어 `favorite`으로 내림, 서버에서 그리는 랜딩 카드는 별표 없음)와 멀티뷰 칸 컨트롤.
- `LiveBrowser`의 "즐겨찾기" 모드(`FavoritesView`)가 방송 중인 사람을 시청자 순으로 위에, 꺼진 사람을 아래에 둔다. 이때 `useLiveList`는 `enabled: false`로 30초 갱신까지 멈춘다. "새 멀티뷰로"는 시청자 많은 4명을 `/multiview?v=` 링크로 연다.
- **방송 시작 알림**: `FavoriteLiveAlerts`를 루트 레이아웃에 한 번 둔다. 알림을 켰을 때만(`soop-moa:favorites:alerts` + 권한 granted) 탭이 뒤에 있어도 1분마다 묻고, 이전 스냅샷에 없던 `broadNo`만 울린다. 켠 직후와 방금 담은 BJ는 이미 켜져 있던 방송이라 울리지 않는다.

### Live filters

- 라이브 목록의 거르기 메뉴(`live-filter-menu.tsx`)로 19세·비밀번호 방송을 숨긴다. 비밀번호 방송은 기본으로 숨긴다(`soop-moa:live:filters`). 즐겨찾기 화면은 직접 고른 것이라 거르지 않는다.
- **SOOP 앱 단위 필터**: `filter/streamer|category|keyword`에 등록한 항목은 이 앱의 `broad/list` 응답에서 빠지고, SOOP가 등록한 항목(type 2)도 함께 빠진다. 등록·삭제·조회에 client_secret이 필요해 관리 화면 없이 `node --env-file=.env.local scripts/soop-filter.mjs <list|add|remove> <type> [값] [사유]`로 운영자가 직접 돌린다. 키워드는 20자, 이모지 불가.

### UI & styling

- Components are **shadcn** (`style: base-nova`) generated on top of **Base UI** (`@base-ui/react`) headless primitives in `src/components/ui/`. Base UI uses a polymorphic `render` prop; when a `Button` renders a non-`<button>` element (e.g. a navigation link), pass `nativeButton={false}` (Base UI defaults it to `true`, which warns otherwise).
- **Tailwind v4** — there is no `tailwind.config`. Theme tokens (the cool-blue "Cinema Grid" design system, light + dark) live in `@theme` / `:root` blocks in `src/app/globals.css`.
- Toasts via `sonner`, theming via `next-themes`, icons via `lucide-react`.
- **3D 아이콘**: `components/ui/icon-3d.tsx`(Microsoft Fluent Emoji 3D, MIT, `public/icons/3d/*.webp` 128px). 32px 이상의 장식 자리(랜딩 단계 카드·가이드 절 제목·빈 상태·404)에만 쓰고 버튼·툴바는 lucide를 유지한다. 새 아이콘은 원본 PNG를 같은 규격 WebP로 줄여 넣고 `Icon3DName`에 이름을 더한다.
- 한글 줄바꿈: `body`에 `word-break: keep-all` + `overflow-wrap: break-word`가 걸려 있다(`globals.css`).

### Security headers

`next.config.ts` sets a strict CSP that only allows SOOP domains (`*.sooplive.com`, `*.sooplive.co.kr`, `*.afreecatv.com`) for `frame-src` / `img-src` / `media-src`, mirrored by `next/image` `remotePatterns`. New external origins must be whitelisted here or embeds/images break. Clarity·채널톡(`CHANNEL_SRC`) 출처도 여기 있다.

### Support

- **채널톡** (`src/components/support/channel-talk.tsx`, `@channel.io/channel-web-sdk-loader`): 루트 레이아웃에 한 번 마운트. 콘텐츠 페이지는 우하단 런처를 띄우고, `/multiview`는 런처가 오른쪽 아래 패널의 SOOP 채팅 입력창을 가리므로 숨긴 채 SDK도 로드하지 않다가 툴바의 "문의" 버튼(`openChannelTalk`)을 누를 때 부팅한다. 헤더 테마 토글을 메신저 색에 맞춘다.

### Brand assets

Favicon / icon / logo / OG images are generated from `public/brand/source-hd.png` by `scripts/gen-brand.mjs` (`node scripts/gen-brand.mjs`, needs `sharp`). The HD master is produced once by `scripts/upscale-source.py` (EDSR super-resolution). Don't hand-edit the generated PNGs — regenerate them.
