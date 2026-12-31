const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/role.middleware");
const ticketUpload = require("../middlewares/ticketUpload.middleware");
const { createTicket, getMyTickets, getAllTickets, updateTicketStatus } = require("../controllers/supportTicket.controller");

router.use(authMiddleware);

router.post("/tickets", authorizeRoles("admin", "superadmin"), ticketUpload.array("screenshots", 3), createTicket);
router.get("/tickets", authorizeRoles("admin", "superadmin"), getMyTickets);
router.get("/tickets/all", authorizeRoles("superadmin"), getAllTickets);
router.patch("/tickets/:ticketId/status", authorizeRoles("superadmin"), updateTicketStatus);

module.exports = router;
