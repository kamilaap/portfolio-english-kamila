import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import db from "../config/db.js";

dotenv.config();

try {
  const name = process.env.ADMIN_NAME || "Portfolio Admin";
  const email = process.env.ADMIN_EMAIL || "kp.herlambang@gmail.com";
  const password = process.env.ADMIN_PASSWORD || "Admin123!";

  const hash = await bcrypt.hash(password, 12);

  await db.query(
    `
    INSERT INTO admins (name, email, password_hash)
    VALUES ($1, $2, $3)
    ON CONFLICT (email)
    DO UPDATE SET
      name = EXCLUDED.name,
      password_hash = EXCLUDED.password_hash
    `,
    [name, email, hash]
  );

  console.log(`Admin ready: ${email}`);
} catch (error) {
  console.error("Seed admin failed:", error);
  process.exitCode = 1;
} finally {
  await db.end();
}