"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { LOGIN_PAUSED_MESSAGE } from "../constants";

// 키는 /api/auth/callback 이 실패할 때 붙이는 auth_error 값
const MESSAGES: Record<string, string> = {
  scope_denied: LOGIN_PAUSED_MESSAGE,
  missing_code: "SOOP 로그인이 취소됐습니다.",
  state_mismatch:
    "로그인 확인 값이 맞지 않습니다. 로그인 버튼을 눌러 다시 시도해 주세요.",
};

const FALLBACK_MESSAGE =
  "SOOP 로그인 처리 중 오류가 났습니다. 잠시 후 다시 시도해 주세요.";

export default function AuthErrorToast() {
  const reason = useSearchParams().get("auth_error");

  useEffect(() => {
    if (!reason) return;
    // id 를 고정해 개발 모드의 effect 이중 실행에도 토스트가 하나만 뜬다
    toast.error(MESSAGES[reason] ?? FALLBACK_MESSAGE, {
      id: "auth-error",
      duration: 8000,
    });
    // 새로고침하거나 주소를 공유할 때 토스트가 다시 뜨지 않게 뗀다
    const url = new URL(window.location.href);
    url.searchParams.delete("auth_error");
    window.history.replaceState(null, "", url);
  }, [reason]);

  return null;
}
