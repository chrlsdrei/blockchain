import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

function getDatabaseUrlFromEnvLocal() {
  const envLocalPath = resolve(process.cwd(), ".env.local");

  if (!existsSync(envLocalPath)) {
    return undefined;
  }

  const envLocal = readFileSync(envLocalPath, "utf8");
  const databaseUrlLine = envLocal
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.startsWith("DATABASE_URL="));

  if (!databaseUrlLine) {
    return undefined;
  }

  return databaseUrlLine
    .slice("DATABASE_URL=".length)
    .trim()
    .replace(/^['"]|['"]$/g, "");
}

const connectionString = process.env.DATABASE_URL ?? getDatabaseUrlFromEnvLocal();

if (!connectionString) {
  throw new Error("DATABASE_URL must be set in the environment or .env.local.");
}

const adapter = new PrismaPg({ connectionString });

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
