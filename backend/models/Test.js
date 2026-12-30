const mongoose = require("mongoose");

const testSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: [true, "Patient is required"]
    },

    testName: {
      type: String,
      required: [true, "Test name is required"],
      trim: true,
      maxlength: 150
    },

    testDate: {
      type: Date,
      required: [true, "Test date is required"]
    },

    status: {
      type: String,
      enum: ["Pending", "In Progress", "Completed"],
      default: "Pending"
    },

    price: {
      type: Number,
      required: [true, "Test price is required"],
      min: [0, "Price cannot be negative"]
    },

    remarks: {
      type: String,
      trim: true,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Test", testSchema);