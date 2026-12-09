require("./src/config/env");

const express = require("express");
const cors = require("cors");

const authRoutes = require("./src/routes/authRoutes");
const jobRoutes = require("./src/routes/jobRoutes");
const dashboardRoutes = require("./src/routes/dashboardRoutes");
const resumeRoutes = require("./src/routes/resumeRoutes");
const aiRoutes = require("./src/routes/aiRoutes");
const interviewRoutes = require("./src/routes/interviewRoutes");
const errorHandler = require("./src/middleware/errorMiddleware");

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  ...(process.env.CORS_ORIGIN || process.env.FRONTEND_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
];

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Origin not allowed by CORS"));
  },
  credentials: false
}));
app.use(express.json({ limit: "1mb" }));

app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/resumes", resumeRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/interview", interviewRoutes);

app.get("/", (req, res) => {
  res.send("Career Pilot AI Backend is Running");
});

app.use(errorHandler);

module.exports = app;