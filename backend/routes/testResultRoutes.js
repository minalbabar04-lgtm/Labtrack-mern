const express = require("express");
const {
  createTestResult,
  getTestResults,
  getTestResultById,
  getPatientResultHistory,
  updateTestResult,
  approveTestResult,
  deleteTestResult,
  getTestResultReport,
} = require("../controllers/testResultController");

const router = express.Router();

router.route("/").get(getTestResults).post(createTestResult);
router.get("/history/:patientId", getPatientResultHistory);
router.get("/:id/report", getTestResultReport);
router.post("/:id/approve", approveTestResult);
router.route("/:id").get(getTestResultById).put(updateTestResult).delete(deleteTestResult);

module.exports = router;
