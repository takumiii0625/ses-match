import { clerkClient } from "@clerk/nextjs/server";

// Clerk の Restrictions → Allowlist をアプリから管理するためのヘルパー。
// 許可リストに載っているメールだけが新規サインアップ（Googleログイン）できる。
// Clerk 未設定（ローカル開発）では何もしない。

const clerkEnabled = !!process.env.CLERK_SECRET_KEY;

/** メールを許可リストに追加する（既に存在する場合は成功扱い）。 */
export async function addToAllowlist(email: string) {
  if (!clerkEnabled) return;
  const client = await clerkClient();
  // 重複エラーのメッセージ形式に依存しないよう、先に存在確認する
  // （手動でダッシュボードから追加済みのケースがある）。
  const list = await client.allowlistIdentifiers.getAllowlistIdentifierList({
    limit: 100,
  });
  const exists = list.data.some(
    (a) => a.identifier.toLowerCase() === email.toLowerCase(),
  );
  if (exists) return;
  await client.allowlistIdentifiers.createAllowlistIdentifier({
    identifier: email,
    notify: false,
  });
}

/** メールを許可リストから外す（存在しなければ何もしない）。 */
export async function removeFromAllowlist(email: string) {
  if (!clerkEnabled) return;
  const client = await clerkClient();
  const list = await client.allowlistIdentifiers.getAllowlistIdentifierList({
    limit: 100,
  });
  const hit = list.data.find(
    (a) => a.identifier.toLowerCase() === email.toLowerCase(),
  );
  if (hit) await client.allowlistIdentifiers.deleteAllowlistIdentifier(hit.id);
}

/** Clerk 上のユーザー本体も削除する（ログイン済みユーザーの削除時）。 */
export async function deleteClerkUserByEmail(email: string) {
  if (!clerkEnabled) return;
  const client = await clerkClient();
  const users = await client.users.getUserList({ emailAddress: [email] });
  for (const u of users.data) {
    await client.users.deleteUser(u.id);
  }
}
