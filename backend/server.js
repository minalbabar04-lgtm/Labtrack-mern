const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

const connectDB = require("./config/db");
const errorMiddleware = require("./middleware/errorMiddleware");

dotenv.config();

const app = express();

connectDB();

app.use(cors());
app.use(express.json());

// Import Routes
const patientRoutes = require("./routes/patientRoutes");
const testRoutes = require("./routes/testRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const sampleRoutes = require("./routes/sampleRoutes");
const testResultRoutes = require("./routes/testResultRoutes");
const billingRoutes = require("./routes/billingRoutes");

// Register Routes
app.use("/api/patients", patientRoutes);
app.use("/api/tests", testRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/samples", sampleRoutes);
app.use("/api/test-results", testResultRoutes);
app.use("/api/billing", billingRoutes);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "LabTrack API is running successfully"
  });
});

app.use(errorMiddleware);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
