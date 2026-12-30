const mongoose = require("mongoose");

const trackingEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["Pending", "Collected", "Received", "Rejected"],
      required: true,
    },
    changedAt: { type: Date, required: true, default: Date.now },
    note: { type: String, trim: true, maxlength: 500, default: "" },
  },
  { _id: false }
);

const sampleSchema = new mongoose.Schema(
  {
    sampleNumber: {
      type: String,
      required: [true, "Sample number is required"],
      unique: true,
      trim: true,
      immutable: true,
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: [true, "Patient is required"],
      index: true,
    },
    test: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Test",
      required: [true, "Laboratory test is required"],
      index: true,
    },
    sampleType: {
      type: String,
      enum: ["Blood", "Urine", "Stool", "Other"],
      required: [true, "Sample type is required"],
    },
    collectedAt: {
      type: Date,
      required: [true, "Collection date and time are required"],
    },
    technicianName: {
      type: String,
      required: [true, "Technician name is required"],
      trim: true,
      maxlength: [150, "Technician name cannot exceed 150 characters"],
    },
    status: {
      type: String,
      enum: ["Pending", "Collected", "Received", "Rejected"],
      default: "Pending",
    },
    tracking: { type: [trackingEntrySchema], default: [] },
    notes: { type: String, trim: true, maxlength: [1000, "Notes cannot exceed 1000 characters"], default: "" },
  },
  { timestamps: true }
);

sampleSchema.index({ collectedAt: -1, createdAt: -1 });

module.exports = mongoose.model("Sample", sampleSchema);
