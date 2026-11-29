import db from "../config/db.js";
import fs from "fs";
import path from "path";

const config = {
  materials: ["title", "description", "meeting", "file_url"],
  assignments: ["title", "description", "due_date", "status", "file_url"],
  group_work: ["title", "description", "members", "status", "file_url"],
  post_tests: ["title", "description", "score", "completed_at", "file_url"],
  reflections: ["title", "content", "meeting"],
  gallery: ["title", "description", "image_url"],
};

const uploadableTypes = new Set([
  "materials",
  "assignments",
  "group_work",
  "post_tests",
]);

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
  return [
    contentId,
    contentType,
    file.originalname,
    `/uploads/${file.filename}`,
    file.mimetype,
    file.size,
  ];
}

async function saveFiles(connection, contentId, contentType, files = []) {
  for (const file of files) {
    await connection.query(
      `
      INSERT INTO content_files
      (content_id, content_type, file_name, file_path, file_type, file_size)
      VALUES ($1, $2, $3, $4, $5, $6)
      `,
      fileRecord(file, contentId, contentType)
    );
  }
}

// =========================
// GET CONTENT
// =========================

export async function listContent(req, res) {
  const table = tableFor(req, res);
  if (!table) return;

  try {
    const result = await db.query(
      `SELECT * FROM ${table} ORDER BY id DESC`
    );

    const rows = result.rows;

    if (uploadableTypes.has(table) && rows.length) {
      const ids = rows.map((row) => row.id);

      const placeholders = ids
        .map((_, index) => `$${index + 2}`)
        .join(", ");

      const filesResult = await db.query(
        `
        SELECT id, content_id, file_name, file_path,
               file_type, file_size, created_at
        FROM content_files
        WHERE content_type = $1
        AND content_id IN (${placeholders})
        ORDER BY id ASC
        `,
        [table, ...ids]
      );

      const files = filesResult.rows;
      const byContent = new Map();

      for (const file of files) {
        if (!byContent.has(file.content_id)) {
          byContent.set(file.content_id, []);
        }

        byContent.get(file.content_id).push(file);
      }

      rows.forEach((row) => {
        row.files = byContent.get(row.id) || [];
      });
    }

    res.json(rows);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to retrieve content.",
    });
  }
}

// =========================
// CREATE CONTENT
// =========================

export async function createContent(req, res) {
  const table = tableFor(req, res);
  if (!table) return;

  if (!req.body.title?.trim()) {
    return res.status(400).json({
      message: "Title is required.",
    });
  }

  if (req.files?.length && !uploadableTypes.has(table)) {
    return res.status(400).json({
      message: "File attachments are not enabled for this content type.",
    });
  }

  const connection = await db.connect();

  try {
    const fields = config[table];

    const values = fields.map(
      (field) => req.body[field] ?? ""
    );

    const columns = fields.join(", ");

    const placeholders = fields
      .map((_, index) => `$${index + 1}`)
      .join(", ");

    await connection.query("BEGIN");

    const result = await connection.query(
      `
      INSERT INTO ${table} (${columns})
      VALUES (${placeholders})
      RETURNING id
      `,
      values
    );

    const contentId = result.rows[0].id;

    await saveFiles(
      connection,
      contentId,
      table,
      req.files || []
    );

    await connection.query("COMMIT");

    const contentResult = await db.query(
      `SELECT * FROM ${table} WHERE id = $1`,
      [contentId]
    );

    res.status(201).json(contentResult.rows[0]);
  } catch (error) {
    await connection.query("ROLLBACK");

    (req.files || []).forEach((file) => {
      fs.unlink(
        path.join(uploadDir, file.filename),
        () => {}
      );
    });

    console.error(error);

    res.status(500).json({
      message: "Failed to create content.",
    });
  } finally {
    connection.release();
  }
}

// =========================
// UPDATE CONTENT
// =========================

export async function updateContent(req, res) {
  const table = tableFor(req, res);
  if (!table) return;

  if (req.files?.length && !uploadableTypes.has(table)) {
    return res.status(400).json({
      message: "File attachments are not enabled for this content type.",
    });
  }

  const connection = await db.connect();

  try {
    const fields = config[table];

    const existingResult = await connection.query(
      `SELECT id FROM ${table} WHERE id = $1`,
      [req.params.id]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        message: "Content not found.",
      });
    }

    if (uploadableTypes.has(table)) {
      const countResult = await connection.query(
        `
        SELECT COUNT(*) AS total
        FROM content_files
        WHERE content_id = $1
        AND content_type = $2
        `,
        [req.params.id, table]
      );

      const totalFiles = Number(
        countResult.rows[0].total
      );

      if (
        totalFiles + (req.files?.length || 0) > 10
      ) {
        (req.files || []).forEach((file) => {
          fs.unlink(
            path.join(uploadDir, file.filename),
            () => {}
          );
        });

        return res.status(400).json({
          message:
            "A maximum of 10 attachments is allowed per content item.",
        });
      }
    }

    const values = fields.map(
      (field) => req.body[field] ?? ""
    );

    const sets = fields
      .map((field, index) => `${field} = $${index + 1}`)
      .join(", ");

    await connection.query("BEGIN");

    await connection.query(
      `
      UPDATE ${table}
      SET ${sets}
      WHERE id = $${fields.length + 1}
      `,
      [...values, req.params.id]
    );

    await saveFiles(
      connection,
      req.params.id,
      table,
      req.files || []
    );

    await connection.query("COMMIT");

    const result = await db.query(
      `SELECT * FROM ${table} WHERE id = $1`,
      [req.params.id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    await connection.query("ROLLBACK");

    (req.files || []).forEach((file) => {
      fs.unlink(
        path.join(uploadDir, file.filename),
        () => {}
      );
    });

    console.error(error);

    res.status(500).json({
      message: "Failed to update content.",
    });
  } finally {
    connection.release();
  }
}

// =========================
// DELETE ATTACHMENT
// =========================

export async function deleteContentFile(req, res) {
  const table = tableFor(req, res);
  if (!table) return;

  if (!uploadableTypes.has(table)) {
    return res.status(400).json({
      message: "Attachments are not enabled for this content type.",
    });
  }

  try {
    const result = await db.query(
      `
      SELECT cf.*
      FROM content_files cf
      INNER JOIN ${table} c
      ON c.id = cf.content_id
      WHERE cf.id = $1
      AND cf.content_id = $2
      AND cf.content_type = $3
      `,
      [
        req.params.fileId,
        req.params.id,
        table,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Attachment not found.",
      });
    }

    await db.query(
      "DELETE FROM content_files WHERE id = $1",
      [req.params.fileId]
    );

    const filename = path.basename(
      result.rows[0].file_path
    );

    fs.unlink(
      path.join(uploadDir, filename),
      () => {}
    );

    res.json({
      message: "Attachment deleted.",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to delete attachment.",
    });
  }
}

// =========================
// DOWNLOAD ATTACHMENT
// =========================

export async function downloadContentFile(req, res) {
  try {
    const result = await db.query(
      "SELECT * FROM content_files WHERE id = $1",
      [req.params.fileId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "File not found.",
      });
    }

    const file = result.rows[0];

    const filename = path.basename(file.file_path);

    const fullPath = path.join(
      uploadDir,
      filename
    );

    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({
        message: "File is missing from server storage.",
      });
    }

    res.download(fullPath, file.file_name);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to download file.",
    });
  }
}

// =========================
// DELETE CONTENT
// =========================

export async function deleteContent(req, res) {
  const table = tableFor(req, res);
  if (!table) return;

  try {
    if (uploadableTypes.has(table)) {
      const filesResult = await db.query(
        `
        SELECT file_path
        FROM content_files
        WHERE content_id = $1
        AND content_type = $2
        `,
        [req.params.id, table]
      );

      await db.query(
        `
        DELETE FROM content_files
        WHERE content_id = $1
        AND content_type = $2
        `,
        [req.params.id, table]
      );

      filesResult.rows.forEach((file) => {
        fs.unlink(
          path.join(
            uploadDir,
            path.basename(file.file_path)
          ),
          () => {}
        );
      });
    }

    const result = await db.query(
      `DELETE FROM ${table} WHERE id = $1`,
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Content not found.",
      });
    }

    res.json({
      message: "Content deleted.",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to delete content.",
    });
  }
}