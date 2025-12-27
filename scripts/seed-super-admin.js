/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const emailRaw = process.env.SUPER_ADMIN_EMAIL || "";
  const password = process.env.SUPER_ADMIN_PASSWORD || "";
  const email = emailRaw.trim().toLowerCase();
  if (!email || !password) {
    console.error("Missing SUPER_ADMIN_EMAIL or SUPER_ADMIN_PASSWORD.");
    process.exit(1);
  }

  const existing = await prisma.internalUser.findMany();
  const ownerExists = existing.find((u) => (u.email || "").toLowerCase() === email);
  if (existing.length > 0 && !ownerExists) {
    throw new Error("Internal user already exists. Set SUPER_ADMIN_EMAIL to the existing owner or clean the table.");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const owner = await prisma.internalUser.upsert({
    where: { email },
    update: { name: "Super Admin", passwordHash, role: "SUPER_ADMIN" },
    create: { email, name: "Super Admin", passwordHash, role: "SUPER_ADMIN" },
  });

  console.log(`Super admin ready: ${owner.email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
