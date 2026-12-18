import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { DELETED_AUTHOR } from "@/lib/supabase/types";

// SOOP Developers Consent 스코프 심사에 이 주소를 낸다. 수집 항목이나 보관·삭제 방식이 바뀌면 본문과 시행일을 함께 고친다
const EFFECTIVE_DATE = "2026년 12월 19일";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description: `${siteConfig.name}가 수집하는 정보와 보관 기간, 처리를 맡기는 곳을 안내합니다.`,
  alternates: { canonical: "/privacy" },
};

const COLLECTED: { when: string; what: string; why: string }[] = [
  {
    when: "SOOP 로그인",
    what: "SOOP 아이디, 닉네임, 프로필 이미지 주소, SOOP 로그인 토큰",
    why: "로그인 상태 유지, 글·댓글 작성자 표시",
  },
  {
    when: "커뮤니티 이용",
    what: "작성한 글·댓글, 좋아요·싫어요, 댓글 알림",
    why: "게시판 운영",
  },
  {
    when: "로그인 후 저장",
    what: "저장한 멀티뷰 구성(이름, 방송 아이디, 배치), 즐겨찾기한 BJ 아이디·닉네임",
    why: "다른 기기에서 같은 구성과 즐겨찾기 사용",
  },
  {
    when: "채팅 문의",
    what: "문의 내용, 직접 남긴 이메일",
    why: "문의 답변",
  },
  {
    when: "사이트 방문",
    what: "방문한 페이지, 클릭·스크롤 같은 이용 기록, 기기·브라우저 정보, 접속 기록(IP 주소 등)",
    why: "서비스 개선, 장애 확인",
  },
];

const PROCESSORS: { name: string; task: string }[] = [
  { name: "Vercel Inc.", task: "사이트 호스팅, 접속 기록 보관" },
  {
    name: "Supabase Inc.",
    task: "커뮤니티 글·댓글·프로필, 멀티뷰 구성·즐겨찾기 저장",
  },
  { name: "Microsoft Corporation (Clarity)", task: "이용 기록 분석" },
  { name: "주식회사 채널코퍼레이션 (채널톡)", task: "채팅 문의 상담" },
];

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold tracking-tight">{title}</h2>
      <div className="text-muted-foreground space-y-3 text-sm leading-relaxed">
        {children}
      </div>
    </section>
  );
}

export default function PrivacyPage() {
  const email = siteConfig.links.email;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-10 flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">개인정보처리방침</h1>
        <p className="text-muted-foreground text-pretty">
          {siteConfig.name}는 개인이 운영하는 비공식 SOOP 멀티뷰 서비스입니다.
          서비스에 꼭 필요한 정보만 받고, 아래 목적 밖으로는 쓰지 않습니다.
        </p>
      </div>

      <div className="space-y-10">
        <Section title="1. 수집하는 정보와 목적">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] border-collapse text-left">
              <thead>
                <tr className="border-border border-b">
                  <th className="text-foreground py-2 pr-4 font-semibold">
                    언제
                  </th>
                  <th className="text-foreground py-2 pr-4 font-semibold">
                    무엇을
                  </th>
                  <th className="text-foreground py-2 font-semibold">왜</th>
                </tr>
              </thead>
              <tbody>
                {COLLECTED.map((row) => (
                  <tr key={row.when} className="border-border/60 border-b">
                    <td className="text-foreground py-2 pr-4 align-top whitespace-nowrap">
                      {row.when}
                    </td>
                    <td className="py-2 pr-4 align-top">{row.what}</td>
                    <td className="py-2 align-top">{row.why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            로그인 정보는 SOOP(주식회사 숲)의 로그인 인증을 거쳐 SOOP에서 받아
            옵니다. 비밀번호는 SOOP 로그인 화면에 직접 입력하며{" "}
            {siteConfig.name}는 받지 않습니다.
          </p>
          <p>
            멀티뷰에 담은 방송과 배치, 즐겨찾기는 기본으로 브라우저 저장소와
            주소에만 남습니다. 로그인하면 즐겨찾기를 서버와 맞추고, &ldquo;내
            구성&rdquo;에서 저장을 누른 구성만 서버에 보관합니다. 로그인하지
            않아도 멀티뷰는 모두 쓸 수 있습니다.
          </p>
        </Section>

        <Section title="2. 보관 기간">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              SOOP 로그인 토큰: 서버 DB에 저장하지 않고 브라우저의 암호화된
              쿠키에만 최대 30일 보관합니다. 로그아웃하거나 연동을 해제하면 바로
              지워집니다.
            </li>
            <li>
              커뮤니티 프로필(SOOP 아이디·닉네임·프로필 이미지):
              글·댓글·좋아요를 처음 남길 때 저장합니다. 내 프로필 화면에서
              &ldquo;연동 해제&rdquo;를 누르면 바로 지우고, 남긴 좋아요·싫어요와
              받은 알림도 함께 지웁니다.
            </li>
            <li>
              멀티뷰 구성·즐겨찾기: 직접 지우거나 연동을 해제할 때까지
              보관합니다. 연동을 해제하면 바로 지웁니다.
            </li>
            <li>
              커뮤니티 글·댓글: 서비스를 운영하는 동안 보관합니다. 지우면
              화면에서 사라집니다. 연동을 해제해도 글·댓글은 남고 작성자는
              &ldquo;{DELETED_AUTHOR.nick}&rdquo;로 바뀝니다. 기록까지 지우려면
              아래 연락처로 요청해 주세요.
            </li>
            <li>채팅 문의: 삭제를 요청할 때까지 보관합니다.</li>
            <li>
              이용 기록·접속 기록: Microsoft Clarity와 Vercel의 보관 정책을
              따릅니다.
            </li>
          </ul>
        </Section>

        <Section title="3. 처리를 맡기는 곳">
          <ul className="list-disc space-y-1.5 pl-5">
            {PROCESSORS.map((p) => (
              <li key={p.name}>
                <span className="text-foreground">{p.name}</span>: {p.task}
              </li>
            ))}
          </ul>
          <p>
            Vercel, Supabase, Microsoft는 해외 사업자라 정보가 국외 서버에
            저장될 수 있습니다.
          </p>
          <p>법령에 근거가 있는 경우를 빼고 제3자에게 제공하지 않습니다.</p>
        </Section>

        <Section title="4. 쿠키">
          <p>
            로그인 상태를 유지하는 쿠키와 Microsoft Clarity, 채널톡이 쓰는
            쿠키가 있습니다. 브라우저 설정에서 쿠키를 막을 수 있지만, 그러면
            로그인은 할 수 없습니다.
          </p>
        </Section>

        <Section title="5. 이용자의 권리">
          <p>
            내 정보의 열람, 정정, 삭제, 처리 정지를 언제든 요청할 수 있습니다.
            커뮤니티 프로필은 내 프로필 화면의 &ldquo;연동 해제&rdquo;로 직접
            지울 수 있고, 그 밖의 요청은 사이트의 채팅 문의나 아래 이메일로 알려
            주시면 바로 처리합니다.
          </p>
        </Section>

        <Section title="6. 개인정보 보호책임자">
          <p>
            엄성준 ·{" "}
            <a
              href={`mailto:${email}`}
              className="text-foreground underline underline-offset-2"
            >
              {email}
            </a>
          </p>
        </Section>

        <p className="text-muted-foreground text-xs">
          시행일: {EFFECTIVE_DATE}
        </p>
      </div>
    </div>
  );
}
