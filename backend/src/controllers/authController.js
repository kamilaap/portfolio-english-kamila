import db from "../config/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Email and password are required." });
    const [rows] = await db.query("SELECT id, name, email, password_hash FROM admins WHERE email = ? LIMIT 1", [email]);
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) {
      return res.status(401).json({ message: "Incorrect email or password." });
    }
    const token = jwt.sign({ id: rows[0].id, email: rows[0].email, name: rows[0].name }, process.env.JWT_SECRET, { expiresIn: "8h" });
    res.json({ token, admin: { id: rows[0].id, name: rows[0].name, email: rows[0].email } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Login failed." });
  }
}
