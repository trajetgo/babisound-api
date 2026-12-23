const express = require("express");

const router = express.Router();

router.use(
    "/auth",
    require('./routes/auth.routes')
);

router.use(
    "/users",
    require('./routes/user.routes')
);

router.use(
    "/studios",
    require('./routes/studio.routes')
);

router.use(
    "/bookings",
    require('./routes/booking.routes')
);

router.use(
    "/owner",
    require('./routes/owner.routes')
);

module.exports = router;