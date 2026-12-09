import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentOrg } from "@/lib/current-org";
import { requireAdmin } from "@/lib/current-user";
import { addToAllowlist } from "@/lib/clerk-admin";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * メンバーを追加する（管理者のみ）。
 * DBにユーザーを作成し、Clerkの許可リストにメールを追加する。
 * 追加された人は /sign-in から Google でログインできるようになる。
 */
export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "管理者権限が必要です" }, { status: 403 });
    }

    const body = (await req.json()) as {
      name?: string;
      email?: string;
      role?: string;
    };
    const name = body.name?.trim();
    const email = body.email?.trim().toLowerCase();
    const role = body.role === "ADMIN" ? "ADMIN" : "MEMBER";

    if (!name) {
      return NextResponse.json({ error: "名前を入力してください" }, { status: 400 });
    }
    if (!email || !EMAIL_RE.test(email)) {
      return NextResponse.json(
        { error: "有効なメールアドレスを入力してください" },
        { status: 400 },
      );
    }

    // 既存ユーザー（例: seed済みメンバー）は許可リスト登録だけ行い、
    // Googleでログインできる状態にする。
    const dup = await prisma.user.findUnique({ where: { email } });
    if (dup) {
      await addToAllowlist(email);
      return NextResponse.json({ ok: true, user: dup, existing: true });
    }

    const org = await getCurrentOrg();
    // 先に Clerk の許可リストへ（失敗したらDBにも作らない）
    await addToAllowlist(email);
    const user = await prisma.user.create({
      data: { orgId: org.id, name, email, role },
    });
    return NextResponse.json({ ok: true, user });
  } catch (err) {
    console.error("[POST /api/members]", err);
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
