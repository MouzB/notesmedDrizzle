// drizzle.config.ts
import { defineConfig } from "drizzle-kit";
import "dotenv/config"; // make sure .env is loaded

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle/migrations",
  dialect: "mysql",
  dbCredentials: {
    host: process.env.DB_HOST!,
    user: process.env.DB_USER!,
    database: process.env.DB_NAME!,
    // ✅ only include password if it exists
    ...(process.env.DB_PASSWORD ? { password: process.env.DB_PASSWORD } : {}),
  },
});
