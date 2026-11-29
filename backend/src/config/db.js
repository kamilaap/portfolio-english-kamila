import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const db = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "portfolio",

  ssl: process.env.DB_HOST?.includes("neon.tech")
  ? { rejectUnauthorized: false }
  : false,
});

db.on("connect", () => {
  console.log("PostgreSQL connected successfully!");
});

db.on("error", (err) => {
  console.error("PostgreSQL connection error:", err);
});

export default db;   