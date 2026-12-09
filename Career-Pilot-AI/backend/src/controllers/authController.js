const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const isValidEmail = (email) =>
  typeof email === "string" &&
  email.length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const isValidUrl = (value) => {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || "",
  location: user.location || "",
  headline: user.headline || "",
  about: user.about || "",
  careerStatus: user.careerStatus || "",
  targetRole: user.targetRole || "",
  skills: Array.isArray(user.skills) ? user.skills : [],
  linkedinUrl: user.linkedinUrl || "",
  githubUrl: user.githubUrl || "",
  portfolioUrl: user.portfolioUrl || "",
  preferences: {
    applicationReminders: user.preferences?.applicationReminders ?? true,
    interviewReminders: user.preferences?.interviewReminders ?? true,
    careerActivity: user.preferences?.careerActivity ?? true,
    productUpdates: user.preferences?.productUpdates ?? false
  },
  createdAt: user.createdAt,
  updatedAt: user.updatedAt
});

const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (typeof name !== "string" || !name.trim() || name.trim().length > 100 ||
        !isValidEmail(email) || typeof password !== "string" ||
        password.length < 6 || password.length > 128) {
      return res.status(400).json({
        success: false,
        message: "Provide a name (up to 100 characters), valid email, and password between 6 and 128 characters"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    // Check if user already exists
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists"
      });
    }
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword
    });

    // Success response
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: sanitizeUser(newUser)
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "User already exists"
      });
    }

    console.error("Register Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};

//login ka matter likh rha hu abb --

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (!isValidEmail(email) || typeof password !== "string" ||
            password.length < 6 || password.length > 128) {
            return res.status(400).json({
                success: false,
                message: "Provide a valid email and password between 6 and 128 characters"
            });
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // 3. Compare password
        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // 4. Create JWT token
        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        // 5. Send response
        res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: sanitizeUser(user)
        });

    } catch (error) {
        console.error("Login Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

const getCurrentProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    return res.status(200).json({ success: true, user: sanitizeUser(user) });
  } catch (error) {
    console.error("Get profile error:", error.message);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const updateCurrentProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const body = req.body || {};
    const allowed = {
      name: body.name,
      phone: body.phone,
      location: body.location,
      headline: body.headline,
      about: body.about,
      careerStatus: body.careerStatus,
      targetRole: body.targetRole,
      skills: body.skills,
      linkedinUrl: body.linkedinUrl,
      githubUrl: body.githubUrl,
      portfolioUrl: body.portfolioUrl
    };

    if (typeof allowed.name !== "string" || !allowed.name.trim() || allowed.name.trim().length > 100) {
      return res.status(400).json({ success: false, message: "Name is required and must be at most 100 characters" });
    }
    const textLimits = [
      ["phone", 30], ["location", 120], ["headline", 160],
      ["targetRole", 120], ["linkedinUrl", 300], ["githubUrl", 300], ["portfolioUrl", 300]
    ];
    for (const [field, limit] of textLimits) {
      if (allowed[field] !== undefined && (typeof allowed[field] !== "string" || allowed[field].length > limit)) {
        return res.status(400).json({ success: false, message: `${field} is invalid` });
      }
    }
    if (typeof allowed.about !== "string" || allowed.about.length > 1500) {
      return res.status(400).json({ success: false, message: "About must be at most 1500 characters" });
    }
    const careerStatuses = ["", "Student", "Fresher", "Actively looking for a job", "Working professional", "Other"];
    if (allowed.careerStatus !== undefined && !careerStatuses.includes(allowed.careerStatus)) {
      return res.status(400).json({ success: false, message: "Invalid career status" });
    }
    if (!Array.isArray(allowed.skills) || allowed.skills.length > 20 ||
        allowed.skills.some((skill) => typeof skill !== "string" || !skill.trim() || skill.trim().length > 50)) {
      return res.status(400).json({ success: false, message: "Skills must contain up to 20 entries of 50 characters each" });
    }
    for (const field of ["linkedinUrl", "githubUrl", "portfolioUrl"]) {
      if (!isValidUrl(allowed[field])) {
        return res.status(400).json({ success: false, message: `${field} must be a valid HTTP or HTTPS URL` });
      }
    }

    const updates = {
      name: allowed.name.trim(),
      phone: (allowed.phone || "").trim(),
      location: (allowed.location || "").trim(),
      headline: (allowed.headline || "").trim(),
      about: allowed.about.trim(),
      careerStatus: allowed.careerStatus || "",
      targetRole: (allowed.targetRole || "").trim(),
      skills: [...new Map(allowed.skills.map((skill) => [skill.trim().toLowerCase(), skill.trim()])).values()],
      linkedinUrl: (allowed.linkedinUrl || "").trim(),
      githubUrl: (allowed.githubUrl || "").trim(),
      portfolioUrl: (allowed.portfolioUrl || "").trim()
    };

    Object.assign(user, updates);
    await user.save();
    return res.status(200).json({ success: true, message: "Profile updated successfully", user: sanitizeUser(user) });
  } catch (error) {
    console.error("Update profile error:", error.message);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const updatePreferences = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    const body = req.body || {};
    const preferenceFields = ["applicationReminders", "interviewReminders", "careerActivity", "productUpdates"];
    for (const field of preferenceFields) {
      if (body[field] !== undefined && typeof body[field] !== "boolean") {
        return res.status(400).json({ success: false, message: `${field} must be a boolean` });
      }
    }
    for (const field of preferenceFields) {
      if (body[field] !== undefined) user.preferences[field] = body[field];
    }
    await user.save();
    return res.status(200).json({
      success: true,
      message: "Preferences updated successfully",
      preferences: sanitizeUser(user).preferences
    });
  } catch (error) {
    console.error("Update preferences error:", error.message);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body || {};
    if (typeof currentPassword !== "string" || typeof newPassword !== "string" ||
        typeof confirmPassword !== "string") {
      return res.status(400).json({ success: false, message: "All password fields are required" });
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({ success: false, message: "New password must be between 6 and 128 characters" });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: "New passwords do not match" });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    const matches = await bcrypt.compare(currentPassword, user.password);
    if (!matches) {
      return res.status(400).json({ success: false, message: "Current password is incorrect" });
    }
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    return res.status(200).json({ success: true, message: "Password changed successfully" });
  } catch (error) {
    console.error("Change password error:", error.message);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getCurrentProfile,
  updateCurrentProfile,
  updatePreferences,
  changePassword
};