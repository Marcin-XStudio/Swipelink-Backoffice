import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "src/prisma/schema.prisma",
  migrations: {
    path: "src/prisma/migrations",
  },
  datasource: {
    // Prisma 7's config takes a single `url`. We point it at `DATABASE_URL`
    // because the Supabase session pooler (port 5432) works for both runtime
    // and `db pull`. If you ever move runtime to the transaction pooler
    // (port 6543), point `db:pull` at `DIRECT_DATABASE_URL` manually.
    url: env("DATABASE_URL"),
  },
});
