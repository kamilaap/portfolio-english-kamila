import express from "express";
import {getPublicDashboard} from "../controllers/publicDashboardController.js";
const router=express.Router();
router.get("/public",getPublicDashboard);
export default router;
