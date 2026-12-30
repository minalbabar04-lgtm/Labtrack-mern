const mongoose = require("mongoose");
const Patient = require("../models/Patient");
const Test = require("../models/Test");

// CREATE PATIENT
exports.createPatient = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      age,
      gender,
      address
    } = req.body;

    const patient = await Patient.create({
      name,
      email,
      phone,
      age,
      gender,
      address
    });

    return res.status(201).json({
      success: true,
      message: "Patient created successfully",
      data: patient
    });

  } catch (error) {
    next(error);
  }
};

// GET ALL PATIENTS
exports.getPatients = async (req, res, next) => {
  try {
    const patients = await Patient.find().sort({
      createdAt: -1
    });

    return res.status(200).json({
      success: true,
      message: "Patients fetched successfully",
      data: patients
    });

  } catch (error) {
    next(error);
  }
};

// GET PATIENT BY ID
exports.getPatientById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid patient ID"
      });
    }

    const patient = await Patient.findById(id);

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Patient fetched successfully",
      data: patient
    });

  } catch (error) {
    next(error);
  }
};

// UPDATE PATIENT
exports.updatePatient = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid patient ID"
      });
    }

    const patient = await Patient.findByIdAndUpdate(
      id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Patient updated successfully",
      data: patient
    });

  } catch (error) {
    next(error);
  }
};

// DELETE PATIENT
exports.deletePatient = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid patient ID"
      });
    }

    const existingTest = await Test.exists({
      patient: id
    });

    if (existingTest) {
      return res.status(409).json({
        success: false,
        message: "Cannot delete patient because tests are associated with this patient"
      });
    }

    const patient = await Patient.findByIdAndDelete(id);

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Patient deleted successfully",
      data: null
    });

  } catch (error) {
    next(error);
  }
};