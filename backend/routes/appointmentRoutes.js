const express = require("express");
const {
  createAppointment,
  getAppointments,
  getAppointmentById,
  updateAppointment,
  deleteAppointment,
} = require("../controllers/appointmentController");

const router = express.Router();

router.route("/").get(getAppointments).post(createAppointment);
router.route("/:id").get(getAppointmentById).put(updateAppointment).delete(deleteAppointment);

module.exports = router;
