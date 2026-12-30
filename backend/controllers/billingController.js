const crypto = require("crypto");
const mongoose = require("mongoose");
const Bill = require("../models/Bill");
const Payment = require("../models/Payment");
const Patient = require("../models/Patient");
const Test = require("../models/Test");

const patientProjection = "name email phone";
const testProjection = "testName testDate price";

const makeInvoiceNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `INV-${datePart}-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
};

const populateBill = (query) => query
  .populate("patient", patientProjection)
  .populate("tests", testProjection);

const normalizeTestIds = (testIds) => {
  if (!Array.isArray(testIds) || testIds.length === 0) return null;
  const ids = [...new Set(testIds.map(String))];
  if (ids.length !== testIds.length || ids.some((id) => !mongoose.isValidObjectId(id))) return null;
  return ids;
};

const loadBillTests = async (testIds, patientId, res) => {
  const ids = normalizeTestIds(testIds);
  if (!ids) {
    res.status(400).json({ success: false, message: "Select one or more valid laboratory tests" });
    return null;
  }
  const tests = await Test.find({ _id: { $in: ids } });
  if (tests.length !== ids.length) {
    res.status(404).json({ success: false, message: "One or more laboratory tests were not found" });
    return null;
  }
  if (tests.some((test) => String(test.patient) !== String(patientId))) {
    res.status(400).json({ success: false, message: "All selected tests must belong to the selected patient" });
    return null;
  }
  return tests;
};

const validatePatient = async (patientId, res) => {
  if (!mongoose.isValidObjectId(patientId)) {
    res.status(400).json({ success: false, message: "Valid patient ID is required" });
    return false;
  }
  const exists = await Patient.exists({ _id: patientId });
  if (!exists) {
    res.status(404).json({ success: false, message: "Patient not found" });
    return false;
  }
  return true;
};

const applyTotals = (bill, tests, discount) => {
  const subtotal = Number(tests.reduce((sum, test) => sum + Number(test.price || 0), 0).toFixed(2));
  const normalizedDiscount = Number(discount || 0);
  if (!Number.isFinite(normalizedDiscount) || normalizedDiscount < 0 || normalizedDiscount > subtotal) {
    const error = new Error("Discount must be between zero and the subtotal");
    error.statusCode = 400;
    throw error;
  }
  bill.subtotal = subtotal;
  bill.discount = Number(normalizedDiscount.toFixed(2));
  bill.total = Number((subtotal - bill.discount).toFixed(2));
  bill.balance = Number(Math.max(0, bill.total - bill.amountPaid).toFixed(2));
};

const refreshPaymentTotals = async (bill) => {
  const payments = await Payment.find({ bill: bill._id }).select("amount status");
  const completed = payments
    .filter((payment) => payment.status === "Completed")
    .reduce((sum, payment) => sum + payment.amount, 0);
  bill.amountPaid = Number(completed.toFixed(2));
  bill.balance = Number(Math.max(0, bill.total - bill.amountPaid).toFixed(2));
  if (payments.some((payment) => payment.status === "Refunded") && bill.amountPaid === 0) bill.status = "Refunded";
  else if (bill.amountPaid === 0) bill.status = "Pending";
  else if (bill.amountPaid >= bill.total) bill.status = "Paid";
  else bill.status = "Partial";
  await bill.save();
  return bill;
};

exports.createBill = async (req, res, next) => {
  try {
    const { patient, tests: testIds, discount = 0, notes = "" } = req.body;
    if (!(await validatePatient(patient, res))) return;
    const tests = await loadBillTests(testIds, patient, res);
    if (!tests) return;

    const bill = new Bill({ invoiceNumber: makeInvoiceNumber(), patient, tests: tests.map((test) => test._id), notes });
    applyTotals(bill, tests, discount);
    let saved;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        saved = await bill.save();
        break;
      } catch (error) {
        if (error.code !== 11000 || attempt === 2) throw error;
        bill.invoiceNumber = makeInvoiceNumber();
      }
    }
    await saved.populate([{ path: "patient", select: patientProjection }, { path: "tests", select: testProjection }]);
    return res.status(201).json({ success: true, message: "Invoice created successfully", data: saved });
  } catch (error) {
    return next(error);
  }
};

exports.getBills = async (req, res, next) => {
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
        { invoiceNumber: expression },
        { status: expression },
        { patient: { $in: patients.map((patient) => patient._id) } },
        { tests: { $in: tests.map((test) => test._id) } },
      ];
    }
    const [bills, total] = await Promise.all([
      populateBill(Bill.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)),
      Bill.countDocuments(filter),
    ]);
    return res.status(200).json({ success: true, message: "Invoices fetched successfully", data: bills, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) {
    return next(error);
  }
};

exports.getBillById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Invalid bill ID" });
    const bill = await populateBill(Bill.findById(id));
    if (!bill) return res.status(404).json({ success: false, message: "Invoice not found" });
    return res.status(200).json({ success: true, message: "Invoice fetched successfully", data: bill });
  } catch (error) {
    return next(error);
  }
};

exports.updateBill = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Invalid bill ID" });
    const bill = await Bill.findById(id);
    if (!bill) return res.status(404).json({ success: false, message: "Invoice not found" });
    if (bill.status === "Refunded") return res.status(409).json({ success: false, message: "Refunded invoices cannot be edited" });

    const patientId = req.body.patient || bill.patient;
    if (req.body.patient && !(await validatePatient(patientId, res))) return;
    let tests = await Test.find({ _id: { $in: bill.tests } });
    if (tests.length !== bill.tests.length) {
      return res.status(409).json({ success: false, message: "A billed test no longer exists and this invoice cannot be updated" });
    }
    if (req.body.tests !== undefined) {
      tests = await loadBillTests(req.body.tests, patientId, res);
      if (!tests) return;
      bill.tests = tests.map((test) => test._id);
    } else if (req.body.patient && tests.some((test) => String(test.patient) !== String(patientId))) {
      return res.status(400).json({ success: false, message: "Selected patient must own every billed test" });
    }
    if (req.body.patient) bill.patient = patientId;
    applyTotals(bill, tests, req.body.discount === undefined ? bill.discount : req.body.discount);
    if (bill.amountPaid > bill.total) {
      return res.status(409).json({ success: false, message: "Final amount cannot be lower than payments already recorded" });
    }
    if (req.body.notes !== undefined) bill.notes = req.body.notes;
    await bill.save();
    await bill.populate([{ path: "patient", select: patientProjection }, { path: "tests", select: testProjection }]);
    return res.status(200).json({ success: true, message: "Invoice updated successfully", data: bill });
  } catch (error) {
    return next(error);
  }
};

exports.deleteBill = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Invalid bill ID" });
    const bill = await Bill.findById(id);
    if (!bill) return res.status(404).json({ success: false, message: "Invoice not found" });
    if (await Payment.exists({ bill: id })) return res.status(409).json({ success: false, message: "Invoices with payment history cannot be deleted" });
    await bill.deleteOne();
    return res.status(200).json({ success: true, message: "Invoice deleted successfully", data: null });
  } catch (error) {
    return next(error);
  }
};

exports.createPayment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Invalid bill ID" });
    const bill = await Bill.findById(id);
    if (!bill) return res.status(404).json({ success: false, message: "Invoice not found" });
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ success: false, message: "Payment amount must be greater than zero" });
    if (amount > bill.balance) return res.status(400).json({ success: false, message: "Payment cannot exceed the outstanding balance" });
    if (bill.status === "Refunded") return res.status(409).json({ success: false, message: "Payments cannot be added to a refunded invoice" });
    const payment = await Payment.create({
      bill: bill._id,
      patient: bill.patient,
      amount,
      method: req.body.method,
      status: req.body.status || "Completed",
      paidAt: req.body.paidAt || new Date(),
      notes: req.body.notes || "",
    });
    await refreshPaymentTotals(bill);
    await payment.populate([{ path: "bill", select: "invoiceNumber" }, { path: "patient", select: patientProjection }]);
    return res.status(201).json({ success: true, message: "Payment recorded successfully", data: payment });
  } catch (error) {
    return next(error);
  }
};

exports.getPaymentHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Invalid bill ID" });
    const billExists = await Bill.exists({ _id: id });
    if (!billExists) return res.status(404).json({ success: false, message: "Invoice not found" });
    const payments = await Payment.find({ bill: id }).sort({ createdAt: -1 }).populate("patient", patientProjection);
    return res.status(200).json({ success: true, message: "Payment history fetched successfully", data: payments });
  } catch (error) {
    return next(error);
  }
};

exports.refundPayment = async (req, res, next) => {
  try {
    const { paymentId } = req.params;
    if (!mongoose.isValidObjectId(paymentId)) return res.status(400).json({ success: false, message: "Invalid payment ID" });
    const payment = await Payment.findById(paymentId);
    if (!payment) return res.status(404).json({ success: false, message: "Payment not found" });
    if (payment.status !== "Completed") return res.status(409).json({ success: false, message: "Only completed payments can be refunded" });
    payment.status = "Refunded";
    payment.notes = req.body.notes === undefined ? payment.notes : req.body.notes;
    await payment.save();
    const bill = await Bill.findById(payment.bill);
    if (bill) await refreshPaymentTotals(bill);
    await payment.populate([{ path: "bill", select: "invoiceNumber" }, { path: "patient", select: patientProjection }]);
    return res.status(200).json({ success: true, message: "Payment refunded successfully", data: payment });
  } catch (error) {
    return next(error);
  }
};
