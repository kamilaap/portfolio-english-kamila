import fs from "fs";
import path from "path";
import db from "../config/db.js";
import cloudinary from "../config/cloudinary.js";

const uploadDir = path.resolve("uploads");

async function uploadLocal(filename, options = {}) {
  const fullPath = path.join(uploadDir, filename);

  if (!fs.existsSync(fullPath)) {
    console.warn(`SKIP (tidak ada di laptop): ${filename}`);
    return null;
  }

  return cloudinary.uploader.upload(fullPath, {
    folder: "portfolio",
    resource_type: "auto",
    ...options,
  });
}

async function main() {
  const files = await db.query(
    "SELECT id, file_path FROM content_files WHERE file_path LIKE '/uploads/%'"
  );

   for (const row of files.rows) {
    try {
      const result = await uploadLocal(path.basename(row.file_path));
      if (!result) continue;

      await db.query(
        "UPDATE content_files SET file_path = $1, public_id = $2, resource_type = $3 WHERE id = $4",
        [result.secure_url, result.public_id, result.resource_type, row.id]
      );

      console.log(`OK file #${row.id} -> ${result.secure_url}`);
    } catch (error) {
      console.error(`GAGAL file #${row.id} (${row.file_path}): ${error.message}`);
    }
  }

  const profiles = await db.query(
    "SELECT id, photo FROM profiles WHERE photo LIKE '/uploads/%'"
  );

  for (const row of profiles.rows) {
    const result = await uploadLocal(path.basename(row.photo), {
      folder: "portfolio/profile",
      public_id: "profile-photo",
      overwrite: true,
    });
    if (!result) continue;

    await db.query("UPDATE profiles SET photo = $1 WHERE id = $2", [
      result.secure_url,
      row.id,
    ]);

    console.log(`OK foto profil -> ${result.secure_url}`);
  }

  await db.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});