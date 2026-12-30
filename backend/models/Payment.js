const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    bill: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bill",
      required: [true, "Bill is required"],
      index: true,
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: [true, "Patient is required"],
      index: true,
    },
    amount: {
      type: Number,
      required: [true, "Payment amount is required"],
      min: [0.01, "Payment amount must be greater than zero"],
    },
    method: {
      type: String,
      enum: ["Cash", "UPI", "Card", "Bank Transfer"],
      required: [true, "Payment method is required"],
    },
    status: {
      type: String,
      enum: ["Pending", "Completed", "Refunded"],
      default: "Completed",
    },
    paidAt: { type: Date, default: Date.now },
    notes: { type: String, trim: true, maxlength: [500, "Payment notes cannot exceed 500 characters"], default: "" },
  },
  { timestamps: true }
);

paymentSchema.index({ bill: 1, createdAt: -1 });

module.exports = mongoose.model("Payment", paymentSchema);
