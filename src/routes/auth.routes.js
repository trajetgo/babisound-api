const express = require("express");

const controller = require("../controllers/auth.controller");
const authenticate = require("../middlewares/auth.middleware");

const router = express.Router();

router.get(
    "/whoami",
    authenticate,
    controller.whoami
);

router.post(
    "/signin",
    controller.signin
);

router.post(
    "/signup",
    controller.signup
);

router.post(
    "/verify-otp",
    controller.verifyOtp
);

router.post(
    "/resend-otp",
    controller.resendOtp
);

router.delete(
    "/signout",
    authenticate,
    controller.signout
);

router.get(
    "/magic-link/:token",
    controller.consumeMagicLink
);

module.exports = router;