const express = require("express");

const {
  saveProfile,
  getProfile,
} = require("../controllers/profileController");

const router = express.Router();

router.put("/", saveProfile);
router.get("/", getProfile);

module.exports = router;