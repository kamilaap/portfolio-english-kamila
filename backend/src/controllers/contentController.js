import db from "../config/db.js";
import cloudinary, { deleteAsset } from "../config/cloudinary.js";

const allowedTypes = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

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