require("./src/config/env");
const mongoose = require("mongoose");
const app = require("./app");
const { mongoDb } = require("./src/config/db");

const PORT = process.env.PORT || 5000;

const validateRequiredEnv = () => {
  const jwtSecret = (process.env.JWT_SECRET || "").trim();
  if (!jwtSecret) {
    throw new Error("Configuration error: JWT_SECRET is missing");
  }

  if (process.env.NODE_ENV === "production" && jwtSecret.length < 32) {
    console.warn("[Security] JWT_SECRET is shorter than 32 characters; rotate to a stronger secret in production.");
  }
};

const startServer = async () => {
  try {
    validateRequiredEnv();
    await mongoDb();

    const server = app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`${signal} received; closing server gracefully`);
      server.close(async () => {
        try {
          await mongoose.connection.close();
          process.exit(0);
        } catch (closeError) {
          console.error("Error closing MongoDB connection:", closeError.message);
          process.exit(1);
        }
      });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
};

startServer();