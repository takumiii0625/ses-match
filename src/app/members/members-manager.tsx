"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { UserPlus, Trash2 } from "lucide-react";

interface Member {
  id: string;
  name: string;
  email: string;
  role: string; // "ADMIN" | "MEMBER"
}

const ROLE_OPTIONS = [
  { value: "MEMBER", label: "メンバー" },
  { value: "ADMIN", label: "管理者" },
];

export function MembersManager({
  users,
  currentUserId,
  isAdmin,
}: {
  users: Member[];
  currentUserId: string | null;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("MEMBER");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function call(input: string, init: RequestInit) {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await fetch(input, {
        headers: { "Content-Type": "application/json" },
        ...init,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "エラーが発生しました");
        return null;
      }
      router.refresh();
      return data;
    } finally {
      setBusy(false);
    }
  }

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    const data = await call("/api/members", {
      method: "POST",
      body: JSON.stringify({ name, email, role }),
    });
    if (data) {
      setNotice(
        data.existing
          ? `${email} は登録済みのため、ログインできるようにしました。本人に「${location.origin}/sign-in から Google でログイン」と案内してください。`
          : `${email} を追加しました。本人に「${location.origin}/sign-in から Google でログイン」と案内してください。`,
      );
      setName("");
      setEmail("");
      setRole("MEMBER");
    }
  }

  async function changeRole(u: Member, newRole: string) {
    if (newRole === u.role) return;
    await call(`/api/members/${u.id}`, {
      method: "PATCH",
      body: JSON.stringify({ role: newRole }),
    });
  }

  async function removeMember(u: Member) {
    if (
      !confirm(
        `${u.name}（${u.email}）を削除します。以後ログインできなくなります。よろしいですか？`,
      )
    )
      return;
    await call(`/api/members/${u.id}`, { method: "DELETE" });
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      {isAdmin && (
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
            <UserPlus className="h-4 w-4" />
            メンバーを追加
          </div>
          <p className="mb-4 text-xs text-slate-500">
            追加したメールアドレスは Google アカウントでログインできるようになります。
          </p>
          <form onSubmit={addMember} className="flex flex-wrap items-end gap-3">
            <div className="w-40">
              <Label>名前</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="山田太郎"
                required
              />
            </div>
            <div className="w-64">
              <Label>メールアドレス（Google）</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="taro@example.com"
                required
              />
            </div>
            <div className="w-32">
              <Label>権限</Label>
              <Select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                options={ROLE_OPTIONS}
              />
            </div>
            <Button type="submit" disabled={busy}>
              追加
            </Button>
          </form>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          {notice && <p className="mt-3 text-sm text-green-700">{notice}</p>}
        </Card>
      )}

      <Card className="divide-y divide-border">
        {users.map((u) => (
          <div key={u.id} className="flex items-center gap-3 px-5 py-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-500 text-sm font-medium text-white">
              {u.name.slice(0, 1)}
            </div>
            <div className="flex-1">
              <div className="text-sm font-medium text-slate-800">
                {u.name}
                {u.id === currentUserId && (
                  <span className="ml-2 text-xs text-slate-400">（自分）</span>
                )}
              </div>
              <div className="text-xs text-slate-400">{u.email}</div>
            </div>
            {isAdmin ? (
              <>
                <Select
                  className="h-8 w-28 text-xs"
                  value={u.role}
                  onChange={(e) => changeRole(u, e.target.value)}
                  options={ROLE_OPTIONS}
                  disabled={busy}
                />
                <Button
                  variant="danger"
                  size="icon"
                  title="削除"
                  disabled={busy || u.id === currentUserId}
                  onClick={() => removeMember(u)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <Badge tone={u.role === "ADMIN" ? "indigo" : "slate"}>
                {u.role === "ADMIN" ? "管理者" : "メンバー"}
              </Badge>
            )}
          </div>
        ))}
      </Card>
    </div>
  );
}
