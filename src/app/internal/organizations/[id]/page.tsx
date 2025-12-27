import { prisma } from "@/lib/prisma";
import { getInternalUser } from "@/lib/internalAuth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function creditBalance(formData: FormData) {
  "use server";
  const internalUser = await getInternalUser();
  if (!internalUser) redirect("/internal/auth/signin");
  const organizationId = String(formData.get("organizationId") || "");
  const amount = Number(formData.get("amount") || 0);
  if (!organizationId || !Number.isFinite(amount) || amount <= 0) return;

  const settings = await prisma.organizationSettings.findUnique({
    where: { organizationId },
    select: { featureFlags: true },
  });
  const flags = settings?.featureFlags;
  const flagsObj = flags && typeof flags === "object" && !Array.isArray(flags) ? (flags as Record<string, unknown>) : {};
  const currentCents = typeof flagsObj.billingBalanceCents === "number" ? flagsObj.billingBalanceCents : 0;
  const nextFlags = { ...flagsObj, billingBalanceCents: currentCents + Math.round(amount * 100) };

  await prisma.organizationSettings.upsert({
    where: { organizationId },
    create: { organizationId, featureFlags: nextFlags },
    update: { featureFlags: nextFlags },
  });

  revalidatePath(`/internal/organizations/${organizationId}`);
  revalidatePath("/internal/organizations");
}

export default async function OrgDetail({ params }: { params: { id: string } }) {
  const org = await prisma.organization.findUnique({
    where: { id: params.id },
    include: {
      subscription: { include: { plan: true } },
      users: { take: 5, select: { id: true, name: true, email: true, role: true } },
      surveys: { include: { responses: true } },
      slackIntegration: true,
      hrisIntegration: true,
    },
  });
  if (!org) return <div className="text-sm text-slate-600">Not found</div>;

  const settings = await prisma.organizationSettings.findUnique({
    where: { organizationId: org.id },
    select: { featureFlags: true },
  });
  const flags = settings?.featureFlags;
  const flagsObj = flags && typeof flags === "object" && !Array.isArray(flags) ? (flags as Record<string, unknown>) : {};
  const balanceCents = typeof flagsObj.billingBalanceCents === "number" ? flagsObj.billingBalanceCents : 0;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{org.name}</h1>
        <p className="text-sm text-slate-600">Plan: {org.subscription?.plan?.name ?? "Free"}</p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Usage</h2>
        <p className="text-sm text-slate-600">
          Surveys: {org.surveys.length} · Responses: {org.surveys.reduce((a: any, s: any) => a + s.responses.length, 0)}
        </p>
        <div className="mt-2 flex items-center gap-2 text-xs">
          {org.slackIntegration && <span className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-700">Slack</span>}
          {org.hrisIntegration && <span className="rounded-full bg-amber-50 px-2 py-1 text-amber-700">HRIS</span>}
        </div>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Recent users</h2>
        <ul className="mt-2 space-y-1 text-sm text-slate-700">
          {org.users.map((u: any) => (
            <li key={u.id}>
              {u.name} ({u.email}) — {u.role}
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Account balance</h2>
        <p className="text-sm text-slate-600">Current balance: ${(balanceCents / 100).toFixed(2)}</p>
        <form action={creditBalance} className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <input type="hidden" name="organizationId" value={org.id} />
          <input
            name="amount"
            type="number"
            min={1}
            step="0.01"
            placeholder="Amount"
            className="w-32 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <button className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-90">
            Credit balance
          </button>
        </form>
      </div>
    </div>
  );
}
