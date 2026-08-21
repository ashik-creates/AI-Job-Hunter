const express = require("express");

const {
  createJob,
  getAllJobs,
  getJobById,
} = require("../controllers/jobController");

const router = express.Router();

router.post("/", createJob);
router.get("/", getAllJobs);
router.get("/:id", getJobById);

module.exports = router;