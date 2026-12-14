const express = require("express");
const { rateLimit } = require("express-rate-limit");

const {
  registerUser,
  loginUser,
  getCurrentProfile,
  updateCurrentProfile,
  updatePreferences,
  changePassword
} = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later."
  }
});

// Register User
router.post("/register", authLimiter, registerUser);

// Login User
router.post("/login", authLimiter, loginUser);


router.get("/profile", protect, getCurrentProfile);
router.patch("/profile", protect, updateCurrentProfile);
router.patch("/preferences", protect, updatePreferences);
router.patch("/password", authLimiter, protect, changePassword);

module.exports = router;