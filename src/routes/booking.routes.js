const express = require("express");

const controller = require("../controllers/booking.controller");
const authenticate = require("../middlewares/auth.middleware");
const ownerController = require("../controllers/owner.controller");
const requireRole = require("../middlewares/role.middleware");

const router = express.Router();

router.get(
    "/",
    authenticate,
    controller.list
);

router.get(
    "/me",
    authenticate,
    controller.getByUser
);

router.post(
    "/",
    authenticate,
    controller.create
);

router.get(
    "/:id",
    authenticate,
    controller.getById
);

router.post(
    "/:id/review",
    authenticate,
    controller.addReview
);


router.patch(
    "/:id/status",
    authenticate,
    requireRole("OWNER"),
    ownerController.updateBookingStatus
);


module.exports = router;