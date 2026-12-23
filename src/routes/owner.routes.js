const express = require("express");

const authenticate = require("../middlewares/auth.middleware");
const requireRole = require("../middlewares/role.middleware");

const controller = require("../controllers/owner.controller");
const scheduleController = require("../controllers/schedule.controller");
const uploadStudioImage = require("../middlewares/upload.middleware");

const router = express.Router();

// Toutes les routes ci-dessous nécessitent d'être connecté ET d'avoir role === "owner"
router.use(
    authenticate,
    requireRole("OWNER")
);

router.get(
    "/dashboard",
    controller.getDashboard
);

router.patch(
    "/studios/:id/planning", 
    controller.updateStudioPlanning
);

// Emploi du temps sur une période
router.get("/studios/:id/schedule", scheduleController.listByRange);
router.post("/studios/:id/schedule/generate", scheduleController.generate);
router.patch("/schedule/:slotId", scheduleController.toggleSlot);

router.patch(
    "/studios/:id/settings", 
    controller.updateStudioSettings
);

router.patch(
    "/studios/:id/image",
    uploadStudioImage,
    controller.updateStudioImage
);

router.patch(
    "/studios/:id/info", 
    controller.updateStudioInfo
);

module.exports = router;
