import { cache } from "react";
import { currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { getCurrentOrg } from "@/lib/current-org";

const authEnabled = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

// システム管理者（最上位）。Clerk の許可リスト管理も含めて全操作が可能。
// 誤ってDB上の権限が変わっても、このメールのユーザーはログイン時に ADMIN に戻る。
export const SUPER_ADMIN_EMAIL = (
  process.env.SUPER_ADMIN_EMAIL ?? "obfall.dev@gmail.com"
).toLowerCase();

/**
 * ログイン中のユーザーを app の User レコードとして解決する。
 *
 * - Clerk 未設定（ローカル開発）: 先頭の ADMIN ユーザーとして振る舞う
 * - DB に未登録の初回ログイン: 自動でレコードを作成する
 *   （Clerk の許可リストを通過した人だけがここに来られる）
 * - SUPER_ADMIN_EMAIL は常に ADMIN（自己修復）
 *
 * cache() でリクエスト内デデュープ（current-org と同じ方針）。
 */
export const getCurrentUser = cache(async () => {
  if (!authEnabled) {
    return prisma.user.findFirst({
      where: { role: "ADMIN" },
      orderBy: { name: "asc" },
    });
  }

  const cu = await currentUser();
  if (!cu) return null;
  const email = (
    cu.primaryEmailAddress?.emailAddress ?? cu.emailAddresses[0]?.emailAddress
  )?.toLowerCase();
  if (!email) return null;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (email === SUPER_ADMIN_EMAIL && existing.role !== "ADMIN") {
      return prisma.user.update({
        where: { id: existing.id },
        data: { role: "ADMIN" },
      });
    }
    return existing;
  }

  const org = await getCurrentOrg();
  const name = cu.fullName || email.split("@")[0];
  return prisma.user.create({
    data: {
      orgId: org.id,
      email,
      name,
      role: email === SUPER_ADMIN_EMAIL ? "ADMIN" : "MEMBER",
    },
  });
});

/** 管理者のみ許可するAPIのガード。管理者でなければ null を返す。 */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return null;
  return user;
}
