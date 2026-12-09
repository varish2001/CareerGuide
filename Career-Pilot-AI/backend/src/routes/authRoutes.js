const express = require("express");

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

// Register User
router.post("/register", registerUser);

// Login User
router.post("/login", loginUser);


router.get("/profile", protect, getCurrentProfile);
router.patch("/profile", protect, updateCurrentProfile);
router.patch("/preferences", protect, updatePreferences);
router.patch("/password", protect, changePassword);

module.exports = router;