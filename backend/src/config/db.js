import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const isProduction = process.env.NODE_ENV === "production";

const config = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
    }
  : {
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT || 5432),
      user: process.env.DB_USER || "postgres",
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME || "portfolio",
    };

const db = new Pool({
  ...config,
  ssl: isProduction ? { rejectUnauthorized: false } : false,
  max: 3,                       // hemat koneksi di serverless
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 10000,
});

db.on("error", (err) => {
  console.error("PostgreSQL connection error:", err);
});

export default db;