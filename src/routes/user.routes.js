const express = require("express");

const controller = require("../controllers/user.controller.js");

const router = express.Router();

router.get(
    "/:id",
    controller.getById
);

module.exports = router;