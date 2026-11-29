import express from "express";
import {
  listContent, createContent, updateContent, deleteContent,
  deleteContentFile, downloadContentFile
} from "../controllers/contentController.js";
import { requireAdmin } from "../middleware/authMiddleware.js";
import uploadContentFiles from "../middleware/contentUploadMiddleware.js";

const router = express.Router();
router.get("/files/:fileId/download", downloadContentFile);
router.get("/:type", listContent);
router.post("/:type", requireAdmin, uploadContentFiles, createContent);
router.delete("/:type/:id/files/:fileId", requireAdmin, deleteContentFile);
router.put("/:type/:id", requireAdmin, uploadContentFiles, updateContent);
router.delete("/:type/:id", requireAdmin, deleteContent);
export default router;
