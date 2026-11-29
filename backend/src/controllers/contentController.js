import db from "../config/db.js";
import cloudinary, { deleteAsset } from "../config/cloudinary.js";

/* ============================================================
   Konfigurasi
   ============================================================ */

// Tabel konten yang valid (whitelist, aman dipakai di query)
const tables = new Set([
  "materials",
  "assignments",
  "group_work",
  "post_tests",
  "reflections",
  "gallery",
]);

// Tabel yang boleh punya lampiran file
const uploadableTypes = new Set([
  "materials",
  "assignments",
  "group_work",
  "post_tests",
  "reflections",
  "gallery",
]);

const allowedTypes = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

// Kolom yang tidak boleh diisi dari body request
const protectedColumns = new Set(["id", "created_at", "updated_at"]);

const textTypes = new Set(["text", "character varying", "character"]);
const jsonTypes = new Set(["json", "jsonb"]);

/* ============================================================
   Helpers
   ============================================================ */

function getTable(req) {
  const table = req.params.type || req.params.table;
  if (!tables.has(table)) {
    throw new Error("Invalid content type.");
  }
  return table;
}

// Baca daftar kolom tabel langsung dari database (di-cache per instance)
const columnCache = new Map();

async function getColumns(table, client = db) {
  if (columnCache.has(table)) return columnCache.get(table);

  const { rows } = await client.query(
    `SELECT column_name, data_type, is_nullable, column_default
     FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1
     ORDER BY ordinal_position`,
    [table]
  );

  const columns = rows.map((r) => ({
    name: r.column_name,
    type: r.data_type,
    nullable: r.is_nullable === "YES",
    hasDefault: r.column_default !== null,
  }));

  columnCache.set(table, columns);
  return columns;
}

function normalizeValue(value, column) {
  if (value === undefined) return undefined;

  // String kosong -> NULL untuk kolom non-teks (tanggal, angka, dll)
  if (value === "" && !textTypes.has(column.type)) return null;

  if (jsonTypes.has(column.type) && value !== null && typeof value !== "string") {
    return JSON.stringify(value);
  }

  return value;
}

// Ambil hanya field di body yang memang ada sebagai kolom di tabel
function pickFields(body, columns) {
  const fields = [];

  for (const col of columns) {
    if (protectedColumns.has(col.name)) continue;
    if (!Object.prototype.hasOwnProperty.call(body, col.name)) continue;

    fields.push({ column: col, value: normalizeValue(body[col.name], col) });
  }

  return fields;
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

/* ============================================================
   Controllers
   ============================================================ */

export async function listContent(req, res) {
  try {
    const table = getTable(req);

    const { rows } = await db.query(
      `SELECT * FROM "${table}" ORDER BY id DESC`
    );

    const { rows: files } = await db.query(
      `SELECT * FROM content_files WHERE content_type = $1 ORDER BY id ASC`,
      [table]
    );

    const result = rows.map((row) => {
      const rowFiles = files.filter(
        (f) => String(f.content_id) === String(row.id)
      );
      // Frontend membaca `item.files`; `attachments` dipertahankan untuk kompatibilitas
      return { ...row, files: rowFiles, attachments: rowFiles };
    });

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message, message: err.message });
  }
}

export async function createContent(req, res) {
  let connection;
  let attachments = [];

  try {
    const table = getTable(req);
    attachments = readAttachments(req, table);

    const columns = await getColumns(table);
    const fields = pickFields(req.body, columns);

    // Cek kolom wajib (NOT NULL tanpa default) yang belum diisi
    const provided = new Set(fields.map((f) => f.column.name));
    const missing = columns.filter(
      (c) =>
        !protectedColumns.has(c.name) &&
        !c.nullable &&
        !c.hasDefault &&
        !provided.has(c.name)
    );
    if (missing.length) {
      throw new Error(`Missing required field: ${missing.map((m) => m.name).join(", ")}`);
    }

    connection = await db.connect();
    await connection.query("BEGIN");

    let rows;
    if (fields.length) {
      const names = fields.map((f) => `"${f.column.name}"`).join(", ");
      const placeholders = fields.map((_, i) => `$${i + 1}`).join(", ");
      ({ rows } = await connection.query(
        `INSERT INTO "${table}" (${names}) VALUES (${placeholders}) RETURNING id`,
        fields.map((f) => f.value)
      ));
    } else {
      ({ rows } = await connection.query(
        `INSERT INTO "${table}" DEFAULT VALUES RETURNING id`
      ));
    }

    await saveFiles(connection, rows[0].id, table, attachments);
    await connection.query("COMMIT");

    res.status(201).json({ id: rows[0].id });
  } catch (err) {
    console.error(err);
    if (connection) await connection.query("ROLLBACK").catch(() => {});
    await removeUploaded(attachments).catch(() => {});
    res.status(400).json({ error: err.message, message: err.message });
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

    const columns = await getColumns(table);
    const fields = pickFields(req.body, columns);

    // ID file lama yang ingin dihapus (opsional)
    const removeIds = Array.isArray(req.body.removeFileIds)
      ? req.body.removeFileIds.map(Number).filter(Boolean)
      : [];

    connection = await db.connect();
    await connection.query("BEGIN");

    let found;
    if (fields.length) {
      const sets = fields.map((f, i) => `"${f.column.name}" = $${i + 1}`);
      if (columns.some((c) => c.name === "updated_at")) {
        sets.push(`"updated_at" = NOW()`);
      }
      found = await connection.query(
        `UPDATE "${table}" SET ${sets.join(", ")} WHERE id = $${fields.length + 1} RETURNING id`,
        [...fields.map((f) => f.value), id]
      );
    } else {
      found = await connection.query(`SELECT id FROM "${table}" WHERE id = $1`, [id]);
    }

    if (found.rowCount === 0) {
      await connection.query("ROLLBACK");
      await removeUploaded(attachments).catch(() => {});
      return res.status(404).json({ error: "Content not found.", message: "Content not found." });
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
    res.status(400).json({ error: err.message, message: err.message });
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
      `DELETE FROM "${table}" WHERE id = $1`,
      [id]
    );

    if (deleted.rowCount === 0) {
      await connection.query("ROLLBACK");
      return res.status(404).json({ error: "Content not found.", message: "Content not found." });
    }

    await connection.query("COMMIT");

    await removeUploaded(files).catch((e) => console.error(e));

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    if (connection) await connection.query("ROLLBACK").catch(() => {});
    res.status(400).json({ error: err.message, message: err.message });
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
      return res.status(404).json({ error: "File not found.", message: "File not found." });
    }

    await removeUploaded(rows).catch((e) => console.error(e));

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message, message: err.message });
  } finally {
    if (connection) connection.release();
  }
}

export async function downloadContentFile(req, res) {
  try {
    // Frontend memanggil: GET /api/files/:id/download  (id = id file)
    const fileId = Number(req.params.fileId || req.params.id);
    if (!fileId) throw new Error("Invalid id.");

    const { rows } = await db.query(
      `SELECT file_path FROM content_files WHERE id = $1`,
      [fileId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "File not found.", message: "File not found." });
    }

    // Paksa browser mengunduh lewat flag Cloudinary
    const url = rows[0].file_path.replace("/upload/", "/upload/fl_attachment/");
    res.redirect(url);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message, message: err.message });
  }
}