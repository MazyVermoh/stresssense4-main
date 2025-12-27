import { cookies } from "next/headers";
import { prisma } from "./prisma";
import bcrypt from "bcryptjs";
import { env } from "@/config/env";

const INTERNAL_SESSION = "ss_internal_session";
const SUPER_ADMIN_EMAIL = env.SUPER_ADMIN_EMAIL?.toLowerCase();

export async function internalSignIn(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await prisma.internalUser.findUnique({ where: { email: normalizedEmail } });
  if (!user) return null;
  if (SUPER_ADMIN_EMAIL && user.email.toLowerCase() !== SUPER_ADMIN_EMAIL) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return null;
  (await cookies()).set(INTERNAL_SESSION, user.id, { httpOnly: true, sameSite: "lax", path: "/internal" });
  return user;
}

export async function getInternalUser() {
  const id = (await cookies()).get(INTERNAL_SESSION)?.value;
  if (!id) return null;
  const user = await prisma.internalUser.findUnique({ where: { id } });
  if (!user) return null;
  if (SUPER_ADMIN_EMAIL && user.email.toLowerCase() !== SUPER_ADMIN_EMAIL) return null;
  return user;
}

export async function internalSignOut() {
  (await cookies()).delete(INTERNAL_SESSION);
}
