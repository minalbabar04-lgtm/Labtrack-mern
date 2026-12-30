const crypto = require("crypto");
const mongoose = require("mongoose");
const Patient = require("../models/Patient");
const Test = require("../models/Test");
const Sample = require("../models/Sample");

const fields = ["patient", "test", "sampleType", "collectedAt", "technicianName", "status", "notes"];
const patientProjection = "name email phone";
const testProjection = "testName testDate price";

const makeSampleNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `SMP-${datePart}-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
};

const getPayload = (body) =>
  Object.fromEntries(fields.filter((field) => body[field] !== undefined).map((field) => [field, body[field]]));

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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

const populateSample = (query) => query
  .populate("patient", patientProjection)
  .populate("test", testProjection);

exports.createSample = async (req, res, next) => {
  try {
    if (!(await validateReferences(req.body.patient, req.body.test, res))) return;
    const payload = getPayload(req.body);
    payload.sampleNumber = makeSampleNumber();
    payload.tracking = [{
      status: payload.status || "Pending",
      changedAt: new Date(),
      note: "Sample registered",
    }];

    let sample;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        sample = await Sample.create(payload);
        break;
      } catch (error) {
        if (error.code !== 11000 || attempt === 2) throw error;
        payload.sampleNumber = makeSampleNumber();
      }
    }
    await sample.populate([{ path: "patient", select: patientProjection }, { path: "test", select: testProjection }]);
    return res.status(201).json({ success: true, message: "Sample registered successfully", data: sample });
  } catch (error) {
    return next(error);
  }
};

exports.getSamples = async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const search = String(req.query.search || "").trim();
    const filter = {};

    if (search) {
      const expression = new RegExp(escapeRegex(search), "i");
      const [patients, tests] = await Promise.all([
        Patient.find({ name: expression }).select("_id").lean(),
        Test.find({ testName: expression }).select("_id").lean(),
      ]);
      filter.$or = [
        { sampleNumber: expression },
        { sampleType: expression },
        { technicianName: expression },
        { status: expression },
        { patient: { $in: patients.map((patient) => patient._id) } },
        { test: { $in: tests.map((test) => test._id) } },
      ];
    }

    const [samples, total] = await Promise.all([
      populateSample(Sample.find(filter).sort({ collectedAt: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit)),
      Sample.countDocuments(filter),
    ]);
    return res.status(200).json({
      success: true,
      message: "Samples fetched successfully",
      data: samples,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return next(error);
  }
};

exports.getSampleById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid sample ID" });
    }
    const sample = await populateSample(Sample.findById(id));
    if (!sample) return res.status(404).json({ success: false, message: "Sample not found" });
    return res.status(200).json({ success: true, message: "Sample fetched successfully", data: sample });
  } catch (error) {
    return next(error);
  }
};

exports.updateSample = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid sample ID" });
    }
    const sample = await Sample.findById(id);
    if (!sample) return res.status(404).json({ success: false, message: "Sample not found" });
    const payload = getPayload(req.body);
    const patientId = payload.patient || sample.patient;
    const testId = payload.test || sample.test;
    if ((payload.patient || payload.test) && !(await validateReferences(patientId, testId, res))) return;

    if (payload.status && payload.status !== sample.status) {
      sample.tracking.push({
        status: payload.status,
        changedAt: new Date(),
        note: typeof req.body.statusNote === "string" ? req.body.statusNote.trim().slice(0, 500) : "",
      });
    }
    sample.set(payload);
    await sample.save();
    await sample.populate([{ path: "patient", select: patientProjection }, { path: "test", select: testProjection }]);
    return res.status(200).json({ success: true, message: "Sample updated successfully", data: sample });
  } catch (error) {
    return next(error);
  }
};

exports.deleteSample = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid sample ID" });
    }
    const sample = await Sample.findByIdAndDelete(id);
    if (!sample) return res.status(404).json({ success: false, message: "Sample not found" });
    return res.status(200).json({ success: true, message: "Sample deleted successfully", data: null });
  } catch (error) {
    return next(error);
  }
};
