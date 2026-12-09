import { getCurrentOrg, getOrgUsers } from "@/lib/current-org";
import { getCurrentUser } from "@/lib/current-user";
import { MembersManager } from "./members-manager";

export const dynamic = "force-dynamic";

export default async function Page() {
  const org = await getCurrentOrg();
  const [users, me] = await Promise.all([getOrgUsers(org.id), getCurrentUser()]);

  return (
    <div className="p-8">
      <h1 className="mb-1 text-xl font-bold text-slate-800">メンバー</h1>
      <p className="mb-6 text-sm text-slate-500">{org.name}</p>
      <MembersManager
        users={users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
        }))}
        currentUserId={me?.id ?? null}
        isAdmin={me?.role === "ADMIN"}
      />
    </div>
  );
}
