const mongoose = require("mongoose");
const Patient = require("../models/Patient");
const Test = require("../models/Test");
const TestResult = require("../models/TestResult");

const fields = ["patient", "test", "parameters", "status", "isDraft", "notes"];
const projection = "name email phone age gender";
const testProjection = "testName testDate price";

const getPayload = (body) =>
  Object.fromEntries(fields.filter((field) => body[field] !== undefined).map((field) => [field, body[field]]));

const validateReferences = async (patientId, testId, res) => {
  if (!mongoose.isValidObjectId(patientId)) {
    res.status(400).json({ success: false, message: "Valid patient ID is required" });
    return false;
  }
  if (!mongoose.isValidObjectId(testId)) {
    res.status(400).json({ success: false, message: "Valid laboratory test ID is required" });
    return false;
  }

  const [patient, test] = await Promise.all([
    Patient.findById(patientId).select("_id"),
    Test.findById(testId).select("patient"),
  ]);
  if (!patient) {
    res.status(404).json({ success: false, message: "Patient not found" });
    return false;
  }
  if (!test) {
    res.status(404).json({ success: false, message: "Laboratory test not found" });
    return false;
  }
  if (String(test.patient) !== String(patientId)) {
    res.status(400).json({ success: false, message: "Selected test does not belong to the selected patient" });
    return false;
  }
  return true;
};

const populateResult = (query) => query
  .populate("patient", projection)
  .populate("test", testProjection);

exports.createTestResult = async (req, res, next) => {
  try {
    if (!(await validateReferences(req.body.patient, req.body.test, res))) return;
    const payload = getPayload(req.body);
    if (payload.isDraft === undefined) payload.isDraft = false;
    const result = await TestResult.create(payload);
    await result.populate([{ path: "patient", select: projection }, { path: "test", select: testProjection }]);
    return res.status(201).json({ success: true, message: result.isDraft ? "Result draft saved" : "Test result created successfully", data: result });
  } catch (error) {
    return next(error);
  }
};

exports.getTestResults = async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const search = String(req.query.search || "").trim();
    const filter = {};

    if (search) {
      const expression = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      const [patients, tests] = await Promise.all([
        Patient.find({ name: expression }).select("_id").lean(),
        Test.find({ testName: expression }).select("_id").lean(),
      ]);
      filter.$or = [
        { status: expression },
        { "parameters.name": expression },
        { patient: { $in: patients.map((patient) => patient._id) } },
        { test: { $in: tests.map((test) => test._id) } },
      ];
    }

    const [results, total] = await Promise.all([
      populateResult(TestResult.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)),
      TestResult.countDocuments(filter),
    ]);
    return res.status(200).json({
      success: true,
      message: "Test results fetched successfully",
      data: results,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return next(error);
  }
};

exports.getTestResultById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid test result ID" });
    }
    const result = await populateResult(TestResult.findById(id));
    if (!result) return res.status(404).json({ success: false, message: "Test result not found" });
    return res.status(200).json({ success: true, message: "Test result fetched successfully", data: result });
  } catch (error) {
    return next(error);
  }
};

exports.getPatientResultHistory = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    if (!mongoose.isValidObjectId(patientId)) {
      return res.status(400).json({ success: false, message: "Invalid patient ID" });
    }
    const patientExists = await Patient.exists({ _id: patientId });
    if (!patientExists) return res.status(404).json({ success: false, message: "Patient not found" });
    const results = await populateResult(TestResult.find({ patient: patientId }).sort({ createdAt: -1 }));
    return res.status(200).json({ success: true, message: "Previous test results fetched successfully", data: results });
  } catch (error) {
    return next(error);
  }
};

exports.updateTestResult = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid test result ID" });
    }
    const payload = getPayload(req.body);
    const existing = await TestResult.findById(id).select("patient test status");
    if (!existing) return res.status(404).json({ success: false, message: "Test result not found" });
    if (existing.status === "Approved") {
      return res.status(409).json({ success: false, message: "Approved results cannot be edited" });
    }
    const patientId = payload.patient || existing.patient;
    const testId = payload.test || existing.test;
    if ((payload.patient || payload.test) && !(await validateReferences(patientId, testId, res))) return;

    existing.set(payload);
    const result = await existing.save();
    await result.populate([{ path: "patient", select: projection }, { path: "test", select: testProjection }]);
    return res.status(200).json({ success: true, message: result.isDraft ? "Result draft updated" : "Test result updated successfully", data: result });
  } catch (error) {
    return next(error);
  }
};

exports.approveTestResult = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid test result ID" });
    }
    const result = await TestResult.findById(id);
    if (!result) return res.status(404).json({ success: false, message: "Test result not found" });
    if (!result.parameters.length) {
      return res.status(400).json({ success: false, message: "Add at least one result parameter before approval" });
    }
    result.status = "Approved";
    result.isDraft = false;
    result.approvedAt = new Date();
    await result.save();
    await result.populate([{ path: "patient", select: projection }, { path: "test", select: testProjection }]);
    return res.status(200).json({ success: true, message: "Test result approved successfully", data: result });
  } catch (error) {
    return next(error);
  }
};

exports.deleteTestResult = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid test result ID" });
    }
    const result = await TestResult.findByIdAndDelete(id);
    if (!result) return res.status(404).json({ success: false, message: "Test result not found" });
    return res.status(200).json({ success: true, message: "Test result deleted successfully", data: null });
  } catch (error) {
    return next(error);
  }
};

exports.getTestResultReport = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid test result ID" });
    }
    const result = await populateResult(TestResult.findById(id));
    if (!result) return res.status(404).json({ success: false, message: "Test result not found" });
    return res.status(200).json({ success: true, message: "Laboratory report fetched successfully", data: result });
  } catch (error) {
    return next(error);
  }
};
