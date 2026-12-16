import { loadEnvConfig } from "@next/env";
import { defineConfig as ormConfig } from "@prisma/orm-postgres/config";
import { definePrismaConfig } from "prisma/config";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

const connection = process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"];

export default definePrismaConfig({
  skills: {
    agents: ["claude", "cursor", "agents", "devin"],
  },
  orm: ormConfig({
    contract: "./prisma/schema.prisma",
    db: {
      connection,
    },
  }),
});
