const express = require('express');
const controller = require('../controllers/csrf.controller');

const router = express.Router();

router.get('/token', controller.generateToken);

module.exports = router;