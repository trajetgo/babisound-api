const express = require("express");

const controller = require("../controllers/studio.controller");
const authenticate = require("../middlewares/auth.middleware");
const requireRole = require("../middlewares/role.middleware");

const router = express.Router();

router.use(authenticate);

router.get(
    "/",
    controller.list
);

router.get(
    "/by-commune",
    controller.getByCommune
);

router.get(
    "/owners",
    authenticate,
    requireRole('OWNER'),
    controller.getStudiosByOwner
);

router.get(
    "/:id",
    controller.getById
);

router.get(
    "/:id/schedules",
    controller.getSchedules
);


module.exports = router;