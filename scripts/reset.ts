import "dotenv/config";
import { Pool } from "pg";
(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query("drop schema if exists public cascade; create schema public;");
  await pool.query("drop schema if exists drizzle cascade;");
  await pool.end();
  console.log("database reset");
})();
