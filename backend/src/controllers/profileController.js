import db from "../config/db.js";

export async function getProfile(_req, res) {
  try {
    const [rows] = await db.query("SELECT * FROM profiles ORDER BY id ASC LIMIT 1");
    if (!rows.length) return res.status(404).json({ message: "Profile not found." });
    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to load profile." });
  }
}

export async function updateProfile(req, res) {
  try {
    const fields = ["full_name", "student_id", "class", "study_program", "campus", "bio", "interests", "skills", "learning_goals"];
    const values = fields.map((field) => req.body[field] ?? "");
    const [rows] = await db.query("SELECT id FROM profiles ORDER BY id ASC LIMIT 1");
    if (!rows.length) return res.status(404).json({ message: "Profile not found." });
    const assignments = fields.map((field) => `\`${field}\` = ?`).join(", ");
    await db.query(`UPDATE profiles SET ${assignments} WHERE id = ?`, [...values, rows[0].id]);
    const [updated] = await db.query("SELECT * FROM profiles WHERE id = ?", [rows[0].id]);
    res.json({ message: "Profile updated.", profile: updated[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to update profile." });
  }
}

export async function uploadProfilePhoto(req, res) {
  try {
    if (!req.file) return res.status(400).json({ message: "Please select an image." });
    const [rows] = await db.query("SELECT id FROM profiles ORDER BY id ASC LIMIT 1");
    if (!rows.length) return res.status(404).json({ message: "Profile not found." });
    const photo = `/uploads/${req.file.filename}`;
    await db.query("UPDATE profiles SET photo = ? WHERE id = ?", [photo, rows[0].id]);
    res.json({ message: "Photo uploaded.", photo });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Photo upload failed." });
  }
}
