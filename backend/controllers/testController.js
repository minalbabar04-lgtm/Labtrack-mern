const mongoose = require("mongoose");
const Test = require("../models/Test");
const Patient = require("../models/Patient");

// CREATE TEST
exports.createTest = async (req, res, next) => {
  try {
    const {
      patient,
      testName,
      testDate,
      status,
      price,
      remarks
    } = req.body;

    if (!mongoose.isValidObjectId(patient)) {
      return res.status(400).json({
        success: false,
        message: "Valid patient ID is required"
      });
    }

    const patientExists = await Patient.findById(patient);

    if (!patientExists) {
      return res.status(404).json({
        success: false,
        message: "Patient not found"
      });
    }

    const test = await Test.create({
      patient,
      testName,
      testDate,
      status,
      price,
      remarks
    });

    return res.status(201).json({
      success: true,
      message: "Laboratory test created successfully",
      data: test
    });

  } catch (error) {
    next(error);
  }
};

// GET ALL TESTS
exports.getTests = async (req, res, next) => {
  try {
    const tests = await Test.find()
      .populate("patient", "name email phone")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Tests fetched successfully",
      data: tests
    });

  } catch (error) {
    next(error);
  }
};

// GET TEST BY ID
exports.getTestById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid test ID"
      });
    }

    const test = await Test.findById(id)
      .populate("patient", "name email phone");

    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Test not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Test fetched successfully",
      data: test
    });

  } catch (error) {
    next(error);
  }
};

// UPDATE TEST
exports.updateTest = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid test ID"
      });
    }

    if (req.body.patient) {
      if (!mongoose.isValidObjectId(req.body.patient)) {
        return res.status(400).json({
          success: false,
          message: "Invalid patient ID"
        });
      }

      const patientExists = await Patient.exists({
        _id: req.body.patient
      });

      if (!patientExists) {
        return res.status(404).json({
          success: false,
          message: "Patient not found"
        });
      }
    }

    const test = await Test.findByIdAndUpdate(
      id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    ).populate("patient", "name email phone");

    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Test not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Test updated successfully",
      data: test
    });

  } catch (error) {
    next(error);
  }
};

// DELETE TEST
exports.deleteTest = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid test ID"
      });
    }

    const test = await Test.findByIdAndDelete(id);

    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Test not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Laboratory test deleted successfully",
      data: null
    });

  } catch (error) {
    next(error);
  }
};