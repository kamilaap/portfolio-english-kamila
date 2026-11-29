import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import authRoutes from "./routes/authRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import contentRoutes from "./routes/contentRoutes.js";
import publicDashboardRoutes from "./routes/publicDashboardRoutes.js";
import db from "./config/db.js";

dotenv.config();

const app = express();

// Middleware
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());

// Static uploads (untuk lokal)
app.use("/uploads", express.static("uploads"));

// Health check
app.get("/api/health", async (_req, res) => {
  try {
    await db.query("SELECT 1");

    res.json({
      status: "OK",
      message: "API and PostgreSQL are connected.",
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    res.status(500).json({
      status: "ERROR",
      message: "PostgreSQL connection failed.",
    });
  }
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/dashboard", publicDashboardRoutes);
app.use("/api/about", profileRoutes);
app.use("/api", contentRoutes);

// Error handler
app.use((error, _req, res, _next) => {
  console.error("Server error:", error);

  res.status(400).json({
    message: error.message || "Request failed.",
  });
});

// Local server
if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

export default app;