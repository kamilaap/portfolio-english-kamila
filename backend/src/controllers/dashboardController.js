import db from "../config/db.js";

export async function getDashboard(_req, res) {
  try {
    const tables = [
      "materials",
      "assignments",
      "group_work",
      "post_tests",
      "reflections",
      "gallery",
    ];

    const counts = {};

    for (const table of tables) {
      const result = await db.query(
        `SELECT COUNT(*) AS total FROM ${table}`
      );

      counts[table] = Number(result.rows[0].total);
    }

    res.json(counts);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to load dashboard.",
    });
  }
}