import db from "./src/config/db.js";

try {
  const result = await db.query("SELECT NOW()");

  console.log("✅ PostgreSQL berhasil terhubung!");
  console.log("Waktu server:", result.rows[0].now);
} catch (error) {
  console.error("❌ Koneksi database gagal:");
  console.error(error.message);
} finally {
  await db.end();
}