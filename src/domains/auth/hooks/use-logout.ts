"use client";

import { useRouter } from "next/navigation";
import { mutate } from "swr";

/** 세션 쿠키가 지워진 뒤 헤더(SWR 세션)와 서버 컴포넌트(/me 등)를 비로그인 상태로 다시 그린다. */
export const useRefreshSignedOut = () => {
  const router = useRouter();

  return async () => {
    await mutate("/api/auth/session");
    router.refresh();
  };
};

/**
 * 로그아웃 공통 훅. 헤더(user-menu)와 /me 페이지 버튼이 함께 쓴다.
 * 자동 로그인 리다이렉트를 없앴으므로 풀 리로드 없이 router.refresh()만으로 /me가 "로그인 필요" 화면이 된다.
 */
export const useLogout = () => {
  const refreshSignedOut = useRefreshSignedOut();

  return async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      await refreshSignedOut();
    }
  };
};
