export default async function handler(req, res) {
  try {
    const { default: app } = await import("../src/server.js");
    return app(req, res);
  } catch (error) {
    console.error("LOAD ERROR:", error);
    return res.status(500).json({
      message: error.message,
      stack: error.stack?.split("\n").slice(0, 6),
    });
  }
}