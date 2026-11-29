import db from "../config/db.js";

export async function getPublicDashboard(_req, res) {
  try {
    const materialsResult = await db.query(
      "SELECT COUNT(*) AS total FROM materials"
    );

    const assignmentsResult = await db.query(
      "SELECT COUNT(*) AS total FROM assignments"
    );

    const reflectionsResult = await db.query(
      "SELECT COUNT(*) AS total FROM reflections"
    );

    res.json({
      materials: Number(materialsResult.rows[0].total),
      assignments: Number(assignmentsResult.rows[0].total),
      reflections: Number(reflectionsResult.rows[0].total),
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to load public statistics.",
    });
  }
}