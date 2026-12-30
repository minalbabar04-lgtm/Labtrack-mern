const mongoose = require("mongoose");

const billSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: [true, "Invoice number is required"],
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
    tests: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Test",
      required: [true, "At least one laboratory test is required"],
    }],
    subtotal: { type: Number, required: true, min: [0, "Subtotal cannot be negative"] },
    discount: { type: Number, default: 0, min: [0, "Discount cannot be negative"] },
    total: { type: Number, required: true, min: [0, "Final amount cannot be negative"] },
    amountPaid: { type: Number, default: 0, min: [0, "Amount paid cannot be negative"] },
    balance: { type: Number, required: true, min: [0, "Balance cannot be negative"] },
    status: {
      type: String,
      enum: ["Pending", "Partial", "Paid", "Refunded"],
      default: "Pending",
    },
    notes: { type: String, trim: true, maxlength: [1000, "Notes cannot exceed 1000 characters"], default: "" },
  },
  { timestamps: true }
);

billSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Bill", billSchema);
