import express from "express";
import { getProfile, updateProfile, uploadProfilePhoto } from "../controllers/profileController.js";
import { requireAdmin } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
const router = express.Router();
router.get("/", getProfile);
router.put("/", requireAdmin, updateProfile);
router.post("/photo", requireAdmin, upload.single("photo"), uploadProfilePhoto);
export default router;
