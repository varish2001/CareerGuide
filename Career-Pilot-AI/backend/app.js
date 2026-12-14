require("./src/config/env");

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");

const { createCorsOptions } = require("./src/config/cors");
const authRoutes = require("./src/routes/authRoutes");
const jobRoutes = require("./src/routes/jobRoutes");
const dashboardRoutes = require("./src/routes/dashboardRoutes");
const resumeRoutes = require("./src/routes/resumeRoutes");
const aiRoutes = require("./src/routes/aiRoutes");
const interviewRoutes = require("./src/routes/interviewRoutes");
const errorHandler = require("./src/middleware/errorMiddleware");

const app = express();

app.set("trust proxy", 1);

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

const corsOptions = createCorsOptions();
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

const sendHealthStatus = (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;
  return res.status(isDbConnected ? 200 : 503).json({
    success: isDbConnected,
    status: isDbConnected ? "ok" : "degraded",
    database: isDbConnected ? "connected" : "disconnected"
  });
};

app.get("/health", sendHealthStatus);
app.get("/api/health", sendHealthStatus);

app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/resumes", resumeRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/interview", interviewRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found"
  });
});

app.get("/", (req, res) => {
  res.send("Career Pilot AI Backend is Running");
});

app.use(errorHandler);

module.exports = app;