const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: [true, "Patient is required"],
      index: true,
    },
    appointmentDate: {
      type: Date,
      required: [true, "Appointment date and time are required"],
    },
    doctorName: {
      type: String,
      required: [true, "Doctor name is required"],
      trim: true,
      maxlength: [150, "Doctor name cannot exceed 150 characters"],
    },
    reason: {
      type: String,
      required: [true, "Appointment reason is required"],
      trim: true,
      maxlength: [1000, "Appointment reason cannot exceed 1000 characters"],
    },
    status: {
      type: String,
      enum: {
        values: ["Pending", "Confirmed", "Completed", "Cancelled"],
        message: "Appointment status is invalid",
      },
      default: "Pending",
    },
  },
  { timestamps: true }
);

appointmentSchema.index({ appointmentDate: 1, createdAt: -1 });

module.exports = mongoose.model("Appointment", appointmentSchema);
