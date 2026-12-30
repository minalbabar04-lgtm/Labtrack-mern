const mongoose = require("mongoose");

const parameterSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Parameter name is required"],
      trim: true,
      maxlength: [150, "Parameter name cannot exceed 150 characters"],
    },
    value: {
      type: mongoose.Schema.Types.Mixed,
      required: [true, "Parameter result is required"],
    },
    unit: { type: String, trim: true, maxlength: 40, default: "" },
    referenceRange: {
      low: { type: Number, min: [0, "Reference lower bound cannot be negative"] },
      high: { type: Number, min: [0, "Reference upper bound cannot be negative"] },
    },
    interpretation: {
      type: String,
      enum: ["High", "Low", "Normal", "Unclassified"],
      default: "Unclassified",
    },
  },
  { _id: true }
);

const testResultSchema = new mongoose.Schema(
  {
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
    parameters: {
      type: [parameterSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ["Pending", "Processing", "Completed", "Approved"],
      default: "Pending",
    },
    isDraft: { type: Boolean, default: false },
    notes: { type: String, trim: true, maxlength: [2000, "Notes cannot exceed 2000 characters"], default: "" },
    approvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const interpretParameter = (parameter) => {
  const value = parameter.value;
  const numericValue = typeof value === "number" ? value : (typeof value === "string" && value.trim() ? Number(value) : NaN);
  const low = parameter.referenceRange?.low;
  const high = parameter.referenceRange?.high;

  if (!Number.isFinite(numericValue) || (low === undefined && high === undefined)) {
    parameter.interpretation = "Unclassified";
  } else if (low !== undefined && numericValue < low) {
    parameter.interpretation = "Low";
  } else if (high !== undefined && numericValue > high) {
    parameter.interpretation = "High";
  } else {
    parameter.interpretation = "Normal";
  }
};

testResultSchema.pre("validate", function deriveInterpretations() {
  for (const parameter of this.parameters) {
    const low = parameter.referenceRange?.low;
    const high = parameter.referenceRange?.high;
    if (low !== undefined && high !== undefined && low > high) {
      parameter.invalidate("referenceRange", "Reference lower bound cannot exceed upper bound");
    }
    interpretParameter(parameter);
  }
});

testResultSchema.index({ patient: 1, test: 1, createdAt: -1 });

module.exports = mongoose.model("TestResult", testResultSchema);
