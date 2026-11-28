import express from "express";
const router = express.Router();
import { authMiddleware } from "../middlewares/auth.middleware";
import { authorizeRoles } from "../middlewares/role.middleware";
import {
  createWorkspace,
  getAllWorkspaces,
  getMyWorkspaces,
} from "../controllers/workspace.controller";

// Admin creates workspace
router
  .post("/", authMiddleware, authorizeRoles("admin"), createWorkspace)

  // Admin gets own workspaces
  .get("/my", authMiddleware, authorizeRoles("admin"), getMyWorkspaces)

  // Superadmin gets all workspaces
  .get("/", authMiddleware, authorizeRoles("superadmin"), getAllWorkspaces);

export default router;
