import { loadEnvConfig } from "@next/env";
import { defineConfig } from "prisma/config"

loadEnvConfig(
  process.cwd(), 
  process.env.NODE_ENV !== "production"
);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Not env(): `prisma generate` runs on install, also in CI where no URL is set.
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});