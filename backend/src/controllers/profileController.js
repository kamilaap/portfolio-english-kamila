import db from "../config/db.js";
import { uploadBuffer } from "../config/cloudinary.js";

export async function getProfile(_req, res) {
  try {
    const result = await db.query(
      "SELECT * FROM profiles ORDER BY id ASC LIMIT 1"
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Profile not found.",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to load profile.",
    });
  }
}

export async function updateProfile(req, res) {
  try {
    const fields = [
      "full_name",
      "student_id",
      "class",
      "study_program",
      "campus",
      "bio",
      "interests",
      "skills",
      "learning_goals",
    ];

    const values = fields.map(
      (field) => req.body[field] ?? ""
    );

    const profileResult = await db.query(
      "SELECT id FROM profiles ORDER BY id ASC LIMIT 1"
    );

    if (profileResult.rows.length === 0) {
      return res.status(404).json({
        message: "Profile not found.",
      });
    }

    const profileId = profileResult.rows[0].id;

    const assignments = fields
      .map((field, index) => `"${field}" = $${index + 1}`)
      .join(", ");

    await db.query(
      `UPDATE profiles SET ${assignments} WHERE id = $${fields.length + 1}`,
      [...values, profileId]
    );

    const updatedResult = await db.query(
      "SELECT * FROM profiles WHERE id = $1",
      [profileId]
    );

    res.json({
      message: "Profile updated.",
      profile: updatedResult.rows[0],
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to update profile.",
    });
  }
}

export async function uploadProfilePhoto(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Please select an image.",
      });
    }

    const profileResult = await db.query(
      "SELECT id FROM profiles ORDER BY id ASC LIMIT 1"
    );

    if (profileResult.rows.length === 0) {
      return res.status(404).json({
        message: "Profile not found.",
      });
    }

    const profileId = profileResult.rows[0].id;

       const result = await uploadBuffer(req.file.buffer, {
      folder: "portfolio/profile",
      public_id: "profile-photo",
      overwrite: true,
      invalidate: true,
      resource_type: "image",
    });

    const photo = result.secure_url;

    await db.query(
      "UPDATE profiles SET photo = $1 WHERE id = $2",
      [photo, profileId]
    );

    res.json({
      message: "Photo uploaded.",
      photo,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Photo upload failed.",
    });
  }
}