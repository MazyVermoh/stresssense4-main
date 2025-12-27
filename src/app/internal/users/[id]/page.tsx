import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function InternalUserDetail({ params }: { params: { id: string } }) {
  const user = await prisma.user.findUnique({
    where: { id: params.id },
    include: {
      organization: { select: { id: true, name: true, slug: true } },
      teams: { include: { team: true } },
    },
  });

  if (!user) notFound();

  const [member, responsesCount, lastResponse, surveysCreated] = await Promise.all([
    prisma.member.findFirst({
      where: { userId: user.id },
      include: { metrics: true, team: true },
    }),
    prisma.surveyResponse.count({
      where: { inviteToken: { userId: user.id } },
    }),
    prisma.surveyResponse.findFirst({
      where: { inviteToken: { userId: user.id } },
      orderBy: { submittedAt: "desc" },
      select: { submittedAt: true },
    }),
    prisma.survey.count({
      where: { createdById: user.id },
    }),
  ]);

  const teams = (user.teams ?? []).map((t: any) => t.team).filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">User</p>
          <h1 className="text-2xl font-semibold text-slate-900">{user.name}</h1>
          <p className="text-sm text-slate-600">{user.email}</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {user.organization && (
            <Link
              href={`/internal/organizations/${user.organization.id}`}
              className="rounded-full px-3 py-1 text-primary ring-1 ring-primary/30 hover:bg-primary/10"
            >
              View org
            </Link>
          )}
          <Link
            href="/internal/users"
            className="rounded-full px-3 py-1 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
          >
            Back to users
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
        <p>
          Role: <span className="font-semibold text-slate-900">{user.role}</span>
        </p>
        <p>
          Organization:{" "}
          <span className="font-semibold text-slate-900">{user.organization?.name ?? "—"}</span>
        </p>
        <p>
          Created: <span className="font-semibold text-slate-900">{user.createdAt ? new Date(user.createdAt).toLocaleString() : "—"}</span>
        </p>
        <p>
          Updated: <span className="font-semibold text-slate-900">{user.updatedAt ? new Date(user.updatedAt).toLocaleString() : "—"}</span>
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Activity stats</h2>
          <div className="mt-2 space-y-1 text-sm text-slate-700">
            <p>Teams: {teams.length}</p>
            <p>Survey responses: {responsesCount}</p>
            <p>Surveys created: {surveysCreated}</p>
            <p>
              Last response:{" "}
              {lastResponse?.submittedAt ? new Date(lastResponse.submittedAt).toLocaleString() : "—"}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Wellbeing metrics</h2>
          <div className="mt-2 space-y-1 text-sm text-slate-700">
            <p>Last stress index: {member?.metrics?.lastStressIndex ?? "—"}</p>
            <p>Wellbeing: {member?.metrics?.wellbeing ?? "—"}</p>
            <p>Mood: {member?.metrics?.mood ?? "—"}</p>
            <p>Habits completion: {member?.metrics?.habitsCompletion ?? "—"}</p>
            <p>Last updated: {member?.metrics?.lastUpdatedAt ? new Date(member.metrics.lastUpdatedAt).toLocaleString() : "—"}</p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Teams</h2>
        <div className="mt-2 flex flex-wrap gap-2 text-sm">
          {teams.map((team: any) => (
            <span key={team.id} className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">
              {team.name}
            </span>
          ))}
          {teams.length === 0 && <span className="text-slate-500">No teams.</span>}
        </div>
        {member?.team && (
          <p className="mt-3 text-xs text-slate-500">
            Member record: {member.team.name} · last seen {member.lastSeenAt ? new Date(member.lastSeenAt).toLocaleString() : "—"}
          </p>
        )}
      </div>
    </div>
  );
}
