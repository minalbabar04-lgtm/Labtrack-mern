const express = require("express");
const {
  createSample,
  getSamples,
  getSampleById,
  updateSample,
  deleteSample,
} = require("../controllers/sampleController");

const router = express.Router();

router.route("/").get(getSamples).post(createSample);
router.route("/:id").get(getSampleById).put(updateSample).delete(deleteSample);

module.exports = router;
