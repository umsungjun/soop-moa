"use client";

import { useState } from "react";
import { Bookmark, Trash2 } from "lucide-react";
import { toast } from "sonner";
import useSWR from "swr";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { LoginButton } from "@/domains/auth/components/login-button";
import { useSession } from "@/domains/auth/hooks/use-session";
import type { MultiviewPreset } from "@/lib/supabase/types";
import { vodIdFromKey } from "../utils/stream-key";

const PRESETS_URL = "/api/me/presets";
const NAME_MAX = 30;

interface PresetDialogProps {
  /** 지금 구성의 쿼리. 저장할 때만 부른다 */
  getQuery: () => string;
  canSave: boolean;
  onLoad: (query: string) => void;
}

const fetchPresets = async (url: string): Promise<MultiviewPreset[]> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(String(res.status));
  return ((await res.json()) as { presets: MultiviewPreset[] }).presets;
};

const errorMessage = async (res: Response, fallback: string) => {
  const body = (await res.json().catch(() => null)) as {
    error?: string;
  } | null;
  // 500 의 error 는 DB 원문이라 보여 주지 않는다
  return res.status < 500 && body?.error ? body.error : fallback;
};

/** 칸 이름 요약. 다시보기 칸은 BJ id 가 없어 "다시보기"로 적는다 */
const describe = (query: string) =>
  (new URLSearchParams(query).get("v") ?? "")
    .split("|")
    .filter((k) => k && k !== "_")
    .map((k) => (vodIdFromKey(k) ? "다시보기" : k))
    .join(" · ");

/** 툴바의 "내 구성". 로그인한 사용자가 지금 구성을 저장하고 어느 기기에서든 불러온다 */
export default function PresetDialog({
  getQuery,
  canSave,
  onLoad,
}: PresetDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const { user, isAuthenticated, isLoading: sessionLoading } = useSession();
  const userId = user?.userId;
  // 대화상자를 열 때만 받는다. 멀티뷰에 들어올 때마다 묻지 않는다
  const { data, error, isLoading, mutate } = useSWR(
    open && userId ? PRESETS_URL : null,
    fetchPresets,
    // 실패하면 다시 열 때 묻는다. 열어 둔 동안 5초마다 재시도하지 않는다
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      const res = await fetch(PRESETS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed, codec: getQuery() }),
      });
      if (!res.ok) {
        toast.error(await errorMessage(res, "구성을 저장하지 못했어요."));
        return;
      }
      const { preset } = (await res.json()) as { preset: MultiviewPreset };
      await mutate((prev) => [...(prev ?? []), preset], { revalidate: false });
      setName("");
      toast.success(`"${preset.name}" 구성을 저장했어요`);
    } catch {
      toast.error("구성을 저장하지 못했어요.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (preset: MultiviewPreset) => {
    await mutate((prev) => prev?.filter((p) => p.id !== preset.id), {
      revalidate: false,
    });
    const res = await fetch(`${PRESETS_URL}/${preset.id}`, {
      method: "DELETE",
    }).catch(() => null);
    if (!res?.ok && res?.status !== 404) {
      toast.error("구성을 지우지 못했어요.");
      await mutate();
    }
  };

  const load = (preset: MultiviewPreset) => {
    onLoad(preset.codec);
    setOpen(false);
    toast.success(`"${preset.name}" 구성을 불러왔어요`);
  };

  const body = () => {
    if (sessionLoading) return null;
    if (!isAuthenticated) {
      return (
        <div className="flex flex-col items-start gap-3">
          <p className="text-muted-foreground text-sm">
            로그인하면 지금 구성을 저장해 두고 다른 기기에서도 불러올 수 있어요.
          </p>
          <LoginButton size="sm" />
        </div>
      );
    }
    if (!userId) {
      return (
        <p className="text-muted-foreground text-sm">
          SOOP 계정을 식별할 수 없어 구성을 저장할 수 없어요. SOOP 프로필
          이미지를 설정한 뒤 다시 로그인해 주세요.
        </p>
      );
    }

    return (
      <div className="flex flex-col gap-4">
        <form onSubmit={save} className="flex gap-2">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={NAME_MAX}
            placeholder={canSave ? "구성 이름" : "방송을 먼저 추가해 주세요"}
            aria-label="구성 이름"
            disabled={!canSave || saving}
          />
          <Button
            type="submit"
            disabled={!canSave || saving || !name.trim()}
            className="shrink-0"
          >
            {saving ? "저장 중…" : "지금 구성 저장"}
          </Button>
        </form>

        {error ? (
          <p className="text-muted-foreground text-sm">
            저장한 구성을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.
          </p>
        ) : isLoading ? (
          <p className="text-muted-foreground text-sm">불러오는 중…</p>
        ) : !data?.length ? (
          <p className="text-muted-foreground text-sm">
            아직 저장한 구성이 없어요.
          </p>
        ) : (
          <ul className="-mx-2 flex max-h-72 flex-col overflow-y-auto">
            {data.map((p) => (
              <li key={p.id} className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => load(p)}
                  className="hover:bg-muted focus-visible:ring-ring/50 flex min-w-0 flex-1 flex-col items-start rounded-md px-2 py-1.5 text-left outline-none focus-visible:ring-3"
                >
                  <span className="w-full truncate text-sm font-medium">
                    {p.name}
                  </span>
                  <span className="text-muted-foreground w-full truncate font-mono text-xs">
                    {describe(p.codec)}
                  </span>
                </button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => remove(p)}
                  aria-label={`${p.name} 구성 삭제`}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5"
        onClick={() => setOpen(true)}
        aria-label="내 구성"
      >
        <Bookmark />
        <span className="hidden sm:inline">내 구성</span>
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>내 구성</DialogTitle>
          <DialogDescription>
            방송과 화면 배치를 이름 붙여 저장해 두고 한 번에 불러옵니다.
          </DialogDescription>
        </DialogHeader>
        {body()}
      </DialogContent>
    </Dialog>
  );
}
