// 커뮤니티 도메인 계약 타입 — raw DB row를 정규화한 결과(서버·클라이언트 공용).

export type ReactionValue = "like" | "dislike";

/** 작성자 표시 정보 (posts/comments 스냅샷 또는 profiles에서 정규화). */
export interface AuthorRef {
  userId: string;
  nick: string;
  profileImage: string | null;
}

/** 연동 해제한 작성자의 글·댓글이 옮겨 가는 자리. BJ id에는 "-"가 없어 실제 아이디와 겹치지 않는다 */
export const DELETED_AUTHOR = {
  userId: "deleted-user",
  nick: "탈퇴한 사용자",
} as const;

/** 목록용 글 요약 (본문 제외). */
export interface CommunityPostSummary {
  id: string;
  title: string;
  author: AuthorRef;
  likeCount: number;
  dislikeCount: number;
  commentCount: number;
  createdAt: string; // ISO
  isDeleted: boolean;
}

/** 상세용 글 (본문 + 내 반응 포함). */
export interface CommunityPost extends CommunityPostSummary {
  body: string;
  updatedAt: string;
  myReaction: ReactionValue | null;
}

/** 댓글 — replies는 1단계 대댓글만 채워진다(최상위 댓글에서만). */
export interface CommunityComment {
  id: string;
  postId: string;
  parentId: string | null;
  author: AuthorRef;
  body: string;
  createdAt: string; // ISO
  isDeleted: boolean;
  replies: CommunityComment[];
}

/** keyset 페이지네이션 결과. nextCursor가 null이면 마지막 페이지. */
export interface PostListPage {
  list: CommunityPostSummary[];
  nextCursor: string | null;
}

/** comment = 내 글에 달린 댓글, reply = 내 댓글에 달린 답글. */
export type NotificationType = "comment" | "reply";

/** 알림 한 건. 작성자·미리보기는 댓글 작성 시점 스냅샷이다. */
export interface CommunityNotification {
  id: string;
  type: NotificationType;
  postId: string;
  commentId: string;
  actor: AuthorRef;
  preview: string;
  createdAt: string; // ISO
  isRead: boolean;
}

/** 쓰기 시 세션에서 파생되는 작성자 upsert 페이로드. */
export interface ProfileUpsert {
  userId: string;
  nick: string;
  profileImage: string | null;
}

/** 즐겨찾기 한 명. 브라우저 저장소와 서버 동기화가 같은 모양을 쓴다. */
export interface Favorite {
  /** 소문자 */
  bjId: string;
  /** 꺼져 있는 BJ는 닉을 알 길이 없어 담을 때의 닉을 남긴다 */
  bjNick: string;
  addedAt: number;
}

/** 이름을 붙여 저장한 멀티뷰 구성. codec 은 멀티뷰 주소의 쿼리(v·o·l) 그대로다. */
export interface MultiviewPreset {
  id: string;
  name: string;
  codec: string;
  createdAt: string; // ISO
}
