import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, SUPER_ADMIN_EMAIL } from "@/lib/current-user";
import { removeFromAllowlist, deleteClerkUserByEmail } from "@/lib/clerk-admin";

/** 権限（管理者/メンバー）を変更する（管理者のみ）。 */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "管理者権限が必要です" }, { status: 403 });
    }

    const { id } = await ctx.params;
    const body = (await req.json()) as { role?: string };
    const role = body.role === "ADMIN" ? "ADMIN" : "MEMBER";

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    if (target.email === SUPER_ADMIN_EMAIL && role !== "ADMIN") {
      return NextResponse.json(
        { error: "システム管理者の権限は変更できません" },
        { status: 400 },
      );
    }
    // 最後の管理者を降格させない（誰も管理できなくなる）
    if (target.role === "ADMIN" && role === "MEMBER") {
      const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
      if (adminCount <= 1) {
        return NextResponse.json(
          { error: "最後の管理者は降格できません" },
          { status: 400 },
        );
      }
    }

    const user = await prisma.user.update({ where: { id }, data: { role } });
    return NextResponse.json({ ok: true, user });
  } catch (err) {
    console.error("[PATCH /api/members/[id]]", err);
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * メンバーを削除する（管理者のみ）。
 * DBのユーザー・Clerkの許可リスト・Clerkユーザー本体をまとめて消し、
 * 以後ログインできなくする。担当者割当（人材/案件）は自動で未割当になる。
 */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "管理者権限が必要です" }, { status: 403 });
    }

    const { id } = await ctx.params;
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    if (target.id === admin.id) {
      return NextResponse.json(
        { error: "自分自身は削除できません" },
        { status: 400 },
      );
    }
    if (target.email === SUPER_ADMIN_EMAIL) {
      return NextResponse.json(
        { error: "システム管理者は削除できません" },
        { status: 400 },
      );
    }

    await prisma.user.delete({ where: { id } });
    await removeFromAllowlist(target.email);
    await deleteClerkUserByEmail(target.email);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/members/[id]]", err);
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
