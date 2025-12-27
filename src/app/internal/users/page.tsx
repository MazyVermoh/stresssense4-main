import Link from "next/link";
import { prisma } from "@/lib/prisma";

type Props = {
  searchParams?: {
    q?: string;
  };
};

export default async function InternalUsersPage({ searchParams }: Props) {
  const query = (searchParams?.q ?? "").trim();
  const where = query
    ? {
        OR: [
          { name: { contains: query, mode: "insensitive" as const } },
          { email: { contains: query, mode: "insensitive" as const } },
        ],
      }
    : undefined;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        organization: { select: { id: true, name: true, slug: true } },
        teams: true,
      },
    }),
    prisma.user.count({ where }),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Users</h1>
          <p className="text-sm text-slate-600">All registered users across workspaces.</p>
        </div>
        <form className="flex items-center gap-2 text-sm">
          <input
            name="q"
            defaultValue={query}
            placeholder="Search name or email"
            className="w-56 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <button className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100">
            Search
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
        Total users: {total}
      </div>

      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {users.map((user: any) => (
          <div key={user.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
            <div>
              <p className="font-semibold text-slate-900">{user.name}</p>
              <p className="text-xs text-slate-500">
                {user.email} · {user.role} · {user.organization?.name ?? "No org"}
              </p>
              <p className="text-xs text-slate-500">
                Created {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"} · Teams: {user.teams?.length ?? 0}
              </p>
            </div>
            <Link
              href={`/internal/users/${user.id}`}
              className="rounded-full px-3 py-1 text-xs font-semibold text-primary ring-1 ring-primary/30 hover:bg-primary/10"
            >
              View
            </Link>
          </div>
        ))}
        {users.length === 0 && <p className="px-4 py-3 text-sm text-slate-600">No users found.</p>}
      </div>
    </div>
  );
}
