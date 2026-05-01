// Prisma v7 config — datasource URL va seed command dinh nghia o day
import "dotenv/config";
import { defineConfig } from "prisma/config";
import path from "path";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: `ts-node -r tsconfig-paths/register --project ${path.resolve("tsconfig.json")} prisma/seed.ts`,
  },
  datasource: {
    url: process.env["DATABASE_URL"],
  },
});
