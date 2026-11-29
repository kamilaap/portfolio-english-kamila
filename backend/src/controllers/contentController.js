import db from "../config/db.js";
import cloudinary, { deleteAsset } from "../config/cloudinary.js";

// Tabel konten yang valid (whitelist, aman dipakai di query)
// SESUAIKAN dengan nama tabel di database kamu
const tables = new Set(["materials", "assignments", "group_work"]);

// Tabel yang boleh punya lampiran file (sebelumnya `uploadableTypes` belum didefinisikan)
const uploadableTypes = new Set(["materials", "assignments", "group_work"]);

const allowedTypes = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

/* ---------- Helpers ---------- */

function getTable(req) {
  // Sesuaikan dengan route kamu: /:type, atau ambil dari req.params.table
  const table = req.params.type || req.params.table;
  if (!tables.has(table)) {
    throw new Error("Invalid content type.");
  }
  return table;
}

export function signUpload(_req, res) {
  const timestamp = Math.round(Date.now() / 1000);
  const folder = "portfolio";

  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder },
    process.env.CLOUDINARY_API_SECRET
  );

  res.json({
    signature,
    timestamp,
    folder,
    apiKey: process.env.CLOUDINARY_API_KEY,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  });
}

function readAttachments(req, table) {
  const list = Array.isArray(req.body.attachments) ? req.body.attachments : [];

  if (list.length && !uploadableTypes.has(table)) {
    throw new Error("File attachments are not enabled for this content type.");
  }

  if (list.length > 10) {
    throw new Error("A maximum of 10 attachments is allowed per content item.");
  }

  const prefix = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/`;

  return list.map((item) => {
    if (typeof item.file_path !== "string" || !item.file_path.startsWith(prefix)) {
      throw new Error("Invalid attachment URL.");
    }

    if (!allowedTypes.has(item.file_type)) {
      throw new Error("File type not allowed.");
    }

    return {
      file_name: String(item.file_name || "file").slice(0, 255),
      file_path: item.file_path,
      file_type: item.file_type,
      file_size: Number(item.file_size) || 0,
      public_id: String(item.public_id || ""),
      resource_type: String(item.resource_type || "image"),
    };
  });
}

async function removeUploaded(attachments = []) {
  await Promise.all(
    attachments.map((a) => deleteAsset(a.public_id, a.resource_type))
  );
}

async function saveFiles(connection, contentId, contentType, attachments = []) {
  for (const a of attachments) {
    await connection.query(
      `
      INSERT INTO content_files
      (content_id, content_type, file_name, file_path, file_type, file_size, public_id, resource_type)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `,
      [
        contentId,
        contentType,
        a.file_name,
        a.file_path,
        a.file_type,
        a.file_size,
        a.public_id,
        a.resource_type,
      ]
    );
  }
}

/* ---------- Controllers (INI yang sebelumnya hilang) ---------- */

export async function listContent(req, res) {
  try {
    const table = getTable(req);

    const { rows } = await db.query(
      `SELECT * FROM ${table} ORDER BY id DESC`
    );

    const { rows: files } = await db.query(
      `SELECT * FROM content_files WHERE content_type = $1`,
      [table]
    );

    const result = rows.map((row) => ({
      ...row,
      attachments: files.filter((f) => f.content_id === row.id),
    }));

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
}

export async function createContent(req, res) {
  let connection;
  let attachments = [];

  try {
    const table = getTable(req);
    attachments = readAttachments(req, table);

    const { title, description } = req.body;
    if (!title) throw new Error("Title is required.");

    connection = await db.connect();
    await connection.query("BEGIN");

    const { rows } = await connection.query(
      `INSERT INTO ${table} (title, description) VALUES ($1, $2) RETURNING id`,
      [title, description || ""]
    );

    await saveFiles(connection, rows[0].id, table, attachments);
    await connection.query("COMMIT");

    res.status(201).json({ id: rows[0].id });
  } catch (err) {
    console.error(err);
    if (connection) await connection.query("ROLLBACK").catch(() => {});
    // Hapus file yang sudah terlanjur diupload ke Cloudinary
    await removeUploaded(attachments).catch(() => {});
    res.status(400).json({ error: err.message });
  } finally {
    if (connection) connection.release();
  }
}

export async function updateContent(req, res) {
  let connection;
  let attachments = [];

  try {
    const table = getTable(req);
    const id = Number(req.params.id);
    if (!id) throw new Error("Invalid id.");

    attachments = readAttachments(req, table);

    const { title, description } = req.body;
    if (!title) throw new Error("Title is required.");

    // ID file lama yang ingin dihapus (opsional)
    const removeIds = Array.isArray(req.body.removeFileIds)
      ? req.body.removeFileIds.map(Number).filter(Boolean)
      : [];

    connection = await db.connect();
    await connection.query("BEGIN");

    const updated = await connection.query(
      `UPDATE ${table} SET title = $1, description = $2 WHERE id = $3 RETURNING id`,
      [title, description || "", id]
    );

    if (updated.rowCount === 0) {
      await connection.query("ROLLBACK");
      await removeUploaded(attachments).catch(() => {});
      return res.status(404).json({ error: "Content not found." });
    }

    let toRemove = [];
    if (removeIds.length) {
      const { rows } = await connection.query(
        `DELETE FROM content_files
         WHERE id = ANY($1::int[]) AND content_id = $2 AND content_type = $3
         RETURNING public_id, resource_type`,
        [removeIds, id, table]
      );
      toRemove = rows;
    }

    await saveFiles(connection, id, table, attachments);
    await connection.query("COMMIT");

    // Hapus dari Cloudinary setelah DB berhasil
    await removeUploaded(toRemove).catch((e) => console.error(e));

    res.json({ id });
  } catch (err) {
    console.error(err);
    if (connection) await connection.query("ROLLBACK").catch(() => {});
    await removeUploaded(attachments).catch(() => {});
    res.status(400).json({ error: err.message });
  } finally {
    if (connection) connection.release();
  }
}

export async function deleteContent(req, res) {
  let connection;

  try {
    const table = getTable(req);
    const id = Number(req.params.id);
    if (!id) throw new Error("Invalid id.");

    connection = await db.connect();
    await connection.query("BEGIN");

    const { rows: files } = await connection.query(
      `DELETE FROM content_files
       WHERE content_id = $1 AND content_type = $2
       RETURNING public_id, resource_type`,
      [id, table]
    );

    const deleted = await connection.query(
      `DELETE FROM ${table} WHERE id = $1`,
      [id]
    );

    if (deleted.rowCount === 0) {
      await connection.query("ROLLBACK");
      return res.status(404).json({ error: "Content not found." });
    }

    await connection.query("COMMIT");

    await removeUploaded(files).catch((e) => console.error(e));

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    if (connection) await connection.query("ROLLBACK").catch(() => {});
    res.status(400).json({ error: err.message });
  } finally {
    if (connection) connection.release();
  }
}

export async function deleteContentFile(req, res) {
  let connection;

  try {
    const table = getTable(req);
    const contentId = Number(req.params.id);
    const fileId = Number(req.params.fileId);
    if (!contentId || !fileId) throw new Error("Invalid id.");

    connection = await db.connect();

    const { rows } = await connection.query(
      `DELETE FROM content_files
       WHERE id = $1 AND content_id = $2 AND content_type = $3
       RETURNING public_id, resource_type`,
      [fileId, contentId, table]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "File not found." });
    }

    await removeUploaded(rows).catch((e) => console.error(e));

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  } finally {
    if (connection) connection.release();
  }
}

export async function downloadContentFile(req, res) {
  try {
    const table = getTable(req);
    const contentId = Number(req.params.id);
    const fileId = Number(req.params.fileId);
    if (!contentId || !fileId) throw new Error("Invalid id.");

    const { rows } = await db.query(
      `SELECT file_path FROM content_files
       WHERE id = $1 AND content_id = $2 AND content_type = $3`,
      [fileId, contentId, table]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "File not found." });
    }

    // Paksa browser mengunduh lewat flag Cloudinary
    const url = rows[0].file_path.replace("/upload/", "/upload/fl_attachment/");
    res.redirect(url);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
}