"use client";

import { useState } from "react";
import { Unlink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useRefreshSignedOut } from "@/domains/auth/hooks/use-logout";
import { clearFavoritesSyncBase } from "@/hooks/use-favorites";
import { DELETED_AUTHOR } from "@/lib/supabase/types";

/** /me 의 SOOP 연동 해제. 확인 창에서 지워지는 것과 남는 것을 알린 뒤 처리한다. */
export default function UnlinkButton() {
  const refreshSignedOut = useRefreshSignedOut();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const unlink = async () => {
    setPending(true);
    try {
      const res = await fetch("/api/auth/unlink", { method: "POST" });
      if (!res.ok) throw new Error(String(res.status));
      clearFavoritesSyncBase();
      setOpen(false);
      toast.success("SOOP 연동을 해제했습니다.");
      await refreshSignedOut();
    } catch {
      toast.error("연동을 해제하지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Unlink />
        연동 해제
      </Button>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>SOOP 연동을 해제할까요?</DialogTitle>
          <DialogDescription render={<div />} className="space-y-2">
            <p>
              커뮤니티 프로필(SOOP 아이디·닉네임·프로필 이미지)과 남긴
              좋아요·싫어요, 받은 알림, 저장한 멀티뷰 구성, 서버에 맞춰 둔
              즐겨찾기를 바로 지웁니다. 이 브라우저의 즐겨찾기는 남습니다.
            </p>
            <p>
              쓴 글과 댓글은 남고 작성자가 &ldquo;{DELETED_AUTHOR.nick}&rdquo;로
              바뀝니다. 지우고 싶은 글은 먼저 삭제해 주세요.
            </p>
            <p>로그인 정보도 함께 지워져 로그아웃됩니다.</p>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={pending} />}>
            취소
          </DialogClose>
          <Button variant="destructive" onClick={unlink} disabled={pending}>
            {pending ? "해제하는 중…" : "연동 해제"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
