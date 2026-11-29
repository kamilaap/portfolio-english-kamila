import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const db = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "my_learning_journey",
});

db.on("connect", () => {
  console.log("PostgreSQL connected successfully!");
});

db.on("error", (err) => {
  console.error("PostgreSQL connection error:", err);
});

export default db;   