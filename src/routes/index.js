const express = require("express");
const verifyCsrf = require("../middlewares/csrf.middleware");

const router = express.Router();

router.use(
    "/csrf",
    require("./csrf.routes")
);

router.use(verifyCsrf);

router.use(
    "/auth",
    require('./auth.routes')
);

router.use(
    "/users",
    require('./user.routes')
);

router.use(
    "/studios",
    require('./studio.routes')
);

router.use(
    "/bookings",
    require('./booking.routes')
);

router.use(
    "/owner",
    require("./owner.routes")
);

module.exports = router;