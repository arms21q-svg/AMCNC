import { config } from "dotenv";
import { createHash } from "crypto";
import pg from "pg";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

config({ path: ".env.local", override: true });
config({ path: ".env" });

const connectionString =
  process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL or DIRECT_URL is required");
}

const pool = new pg.Pool({ connectionString, max: 1 });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const NEW_PASSWORD = process.env.ADMIN_RESET_PASSWORD || "admin123";
const TARGET_EMAIL = process.env.ADMIN_RESET_EMAIL || "admin@amcncwood.com";

try {
  const users = await prisma.user.findMany({
    select: { id: true, email: true, active: true, role: true },
  });
  console.log("users:", users);

  const email = users[0]?.email || TARGET_EMAIL;
  const hash = await bcrypt.hash(NEW_PASSWORD, 12);

  const updated = await prisma.user.upsert({
    where: { email },
    update: { password: hash, active: true },
    create: {
      email: TARGET_EMAIL,
      name: "Admin",
      password: hash,
      role: "SUPER_ADMIN",
    },
    select: { email: true, active: true, role: true },
  });

  console.log("reset_ok:", updated.email);
  console.log("password_set: yes (len=" + NEW_PASSWORD.length + ")");
  // fingerprint only — never print password
  console.log(
    "pw_fingerprint:",
    createHash("sha256").update(NEW_PASSWORD).digest("hex").slice(0, 8)
  );
} finally {
  await prisma.$disconnect();
  await pool.end();
}
