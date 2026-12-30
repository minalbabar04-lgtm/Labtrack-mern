const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Patient = require("../models/Patient");

const allowedFields = ["patient", "appointmentDate", "doctorName", "reason", "status"];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const validatePatient = async (patientId, res) => {
  if (!mongoose.isValidObjectId(patientId)) {
    res.status(400).json({ success: false, message: "Valid patient ID is required" });
    return false;
  }

  const patientExists = await Patient.exists({ _id: patientId });
  if (!patientExists) {
    res.status(404).json({ success: false, message: "Patient not found" });
    return false;
  }

  return true;
};

const getPayload = (body) =>
  Object.fromEntries(allowedFields.filter((field) => body[field] !== undefined).map((field) => [field, body[field]]));

exports.createAppointment = async (req, res, next) => {
  try {
    if (!(await validatePatient(req.body.patient, res))) return;

    const appointment = await Appointment.create(getPayload(req.body));
    await appointment.populate("patient", "name email phone");

    return res.status(201).json({
      success: true,
      message: "Appointment created successfully",
      data: appointment,
    });
  } catch (error) {
    return next(error);
  }
};

exports.getAppointments = async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const search = String(req.query.search || "").trim();
    const filter = {};

    if (search) {
      const expression = new RegExp(escapeRegex(search), "i");
      const matchingPatients = await Patient.find({ name: expression }).select("_id").lean();
      filter.$or = [
        { doctorName: expression },
        { reason: expression },
        { status: expression },
        { patient: { $in: matchingPatients.map((patient) => patient._id) } },
      ];
    }

    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .populate("patient", "name email phone")
        .sort({ appointmentDate: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Appointment.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Appointments fetched successfully",
      data: appointments,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return next(error);
  }
};

exports.getAppointmentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid appointment ID" });
    }

    const appointment = await Appointment.findById(id).populate("patient", "name email phone age gender address");
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }

    return res.status(200).json({ success: true, message: "Appointment fetched successfully", data: appointment });
  } catch (error) {
    return next(error);
  }
};

exports.updateAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid appointment ID" });
    }

    const payload = getPayload(req.body);
    if (payload.patient && !(await validatePatient(payload.patient, res))) return;

    const appointment = await Appointment.findByIdAndUpdate(id, payload, {
      new: true,
      runValidators: true,
    }).populate("patient", "name email phone");

    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }

    return res.status(200).json({ success: true, message: "Appointment updated successfully", data: appointment });
  } catch (error) {
    return next(error);
  }
};

exports.deleteAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid appointment ID" });
    }

    const appointment = await Appointment.findByIdAndDelete(id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }

    return res.status(200).json({ success: true, message: "Appointment deleted successfully", data: null });
  } catch (error) {
    return next(error);
  }
};
