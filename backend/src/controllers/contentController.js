import db from "../config/db.js";
import fs from "fs";
import path from "path";

const config = {
  materials: ["title", "description", "meeting", "file_url"],
  assignments: ["title", "description", "due_date", "status", "file_url"],
  group_work: ["title", "description", "members", "status", "file_url"],
  post_tests: ["title", "description", "score", "completed_at", "file_url"],
  reflections: ["title", "content", "meeting"],
  gallery: ["title", "description", "image_url"]
};

const uploadableTypes = new Set(["materials", "assignments", "group_work", "post_tests"]);
const uploadDir = path.resolve("uploads");

function tableFor(req, res) {
  const table = req.params.type;
  if (!config[table]) {
    res.status(404).json({ message: "Content type not found." });
    return null;
  }
  return table;
}

function fileRecord(file, contentId, contentType) {
  return [contentId, contentType, file.originalname, `/uploads/${file.filename}`, file.mimetype, file.size];
}

async function saveFiles(connection, contentId, contentType, files = []) {
  for (const file of files) {
    await connection.query(
      "INSERT INTO content_files (content_id, content_type, file_name, file_path, file_type, file_size) VALUES (?, ?, ?, ?, ?, ?)",
      fileRecord(file, contentId, contentType)
    );
  }
}

export async function listContent(req, res) {
  const table = tableFor(req, res);
  if (!table) return;
  try {
    const [rows] = await db.query(`SELECT * FROM ${table} ORDER BY id DESC`);
    if (uploadableTypes.has(table) && rows.length) {
      const ids = rows.map((row) => row.id);
      const [files] = await db.query(
        `SELECT id, content_id, file_name, file_path, file_type, file_size, created_at FROM content_files WHERE content_type = ? AND content_id IN (${ids.map(() => "?").join(",")}) ORDER BY id ASC`,
        [table, ...ids]
      );
      const byContent = new Map();
      for (const file of files) {
        if (!byContent.has(file.content_id)) byContent.set(file.content_id, []);
        byContent.get(file.content_id).push(file);
      }
      rows.forEach((row) => { row.files = byContent.get(row.id) || []; });
    }
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to retrieve content." });
  }
}

export async function createContent(req, res) {
  const table = tableFor(req, res);
  if (!table) return;
  if (!req.body.title?.trim()) return res.status(400).json({ message: "Title is required." });
  if (req.files?.length && !uploadableTypes.has(table)) {
    return res.status(400).json({ message: "File attachments are not enabled for this content type." });
  }
  const connection = await db.getConnection();
  try {
    const fields = config[table];
    await connection.beginTransaction();
    const values = fields.map((field) => req.body[field] ?? "");
    const columns = fields.map((field) => `\`${field}\``).join(", ");
    const placeholders = fields.map(() => "?").join(", ");
    const [result] = await connection.query(`INSERT INTO ${table} (${columns}) VALUES (${placeholders})`, values);
    await saveFiles(connection, result.insertId, table, req.files || []);
    await connection.commit();
    const [rows] = await db.query(`SELECT * FROM ${table} WHERE id = ?`, [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (error) {
    await connection.rollback();
    (req.files || []).forEach((file) => fs.unlink(path.join(uploadDir, file.filename), () => {}));
    console.error(error);
    res.status(500).json({ message: "Failed to create content." });
  } finally {
    connection.release();
  }
}

export async function updateContent(req, res) {
  const table = tableFor(req, res);
  if (!table) return;
  if (req.files?.length && !uploadableTypes.has(table)) {
    return res.status(400).json({ message: "File attachments are not enabled for this content type." });
  }
  const connection = await db.getConnection();
  try {
    const fields = config[table];
    const [existing] = await connection.query(`SELECT id FROM ${table} WHERE id = ?`, [req.params.id]);
    if (!existing.length) return res.status(404).json({ message: "Content not found." });
    if (uploadableTypes.has(table)) {
      const [[countRow]] = await connection.query("SELECT COUNT(*) AS total FROM content_files WHERE content_id = ? AND content_type = ?", [req.params.id, table]);
      if (countRow.total + (req.files?.length || 0) > 10) {
        (req.files || []).forEach((file) => fs.unlink(path.join(uploadDir, file.filename), () => {}));
        return res.status(400).json({ message: "A maximum of 10 attachments is allowed per content item." });
      }
    }
    await connection.beginTransaction();
    const values = fields.map((field) => req.body[field] ?? "");
    const sets = fields.map((field) => `\`${field}\` = ?`).join(", ");
    await connection.query(`UPDATE ${table} SET ${sets} WHERE id = ?`, [...values, req.params.id]);
    await saveFiles(connection, req.params.id, table, req.files || []);
    await connection.commit();
    const [rows] = await db.query(`SELECT * FROM ${table} WHERE id = ?`, [req.params.id]);
    res.json(rows[0]);
  } catch (error) {
    await connection.rollback();
    (req.files || []).forEach((file) => fs.unlink(path.join(uploadDir, file.filename), () => {}));
    console.error(error);
    res.status(500).json({ message: "Failed to update content." });
  } finally {
    connection.release();
  }
}

export async function deleteContentFile(req, res) {
  const table = tableFor(req, res);
  if (!table) return;
  if (!uploadableTypes.has(table)) return res.status(400).json({ message: "Attachments are not enabled for this content type." });
  try {
    const [rows] = await db.query(
      "SELECT cf.* FROM content_files cf INNER JOIN " + table + " c ON c.id = cf.content_id WHERE cf.id = ? AND cf.content_id = ? AND cf.content_type = ?",
      [req.params.fileId, req.params.id, table]
    );
    if (!rows.length) return res.status(404).json({ message: "Attachment not found." });
    await db.query("DELETE FROM content_files WHERE id = ?", [req.params.fileId]);
    const filename = path.basename(rows[0].file_path);
    fs.unlink(path.join(uploadDir, filename), () => {});
    res.json({ message: "Attachment deleted." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete attachment." });
  }
}

export async function downloadContentFile(req, res) {
  try {
    const [rows] = await db.query("SELECT * FROM content_files WHERE id = ?", [req.params.fileId]);
    if (!rows.length) return res.status(404).json({ message: "File not found." });
    const filename = path.basename(rows[0].file_path);
    const fullPath = path.join(uploadDir, filename);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ message: "File is missing from server storage." });
    res.download(fullPath, rows[0].file_name);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to download file." });
  }
}

export async function deleteContent(req, res) {
  const table = tableFor(req, res);
  if (!table) return;
  try {
    if (uploadableTypes.has(table)) {
      const [files] = await db.query("SELECT file_path FROM content_files WHERE content_id = ? AND content_type = ?", [req.params.id, table]);
      await db.query("DELETE FROM content_files WHERE content_id = ? AND content_type = ?", [req.params.id, table]);
      files.forEach((file) => fs.unlink(path.join(uploadDir, path.basename(file.file_path)), () => {}));
    }
    const [result] = await db.query(`DELETE FROM ${table} WHERE id = ?`, [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Content not found." });
    res.json({ message: "Content deleted." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete content." });
  }
}
