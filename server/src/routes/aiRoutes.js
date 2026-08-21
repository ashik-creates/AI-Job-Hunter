const express = require("express");
const { analyzeJob } = require("../controllers/aiController");

const router = express.Router();

router.post("/match/:id", analyzeJob);

module.exports = router;
