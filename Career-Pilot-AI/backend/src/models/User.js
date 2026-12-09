const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },

    password: {
      type: String,
      required: true,
      minlength: 6
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: ""
    },
    location: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ""
    },
    headline: {
      type: String,
      trim: true,
      maxlength: 160,
      default: ""
    },
    about: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: ""
    },
    careerStatus: {
      type: String,
      enum: ["", "Student", "Fresher", "Actively looking for a job", "Working professional", "Other"],
      default: ""
    },
    targetRole: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ""
    },
    skills: {
      type: [String],
      default: []
    },
    linkedinUrl: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ""
    },
    githubUrl: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ""
    },
    portfolioUrl: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ""
    },
    preferences: {
      applicationReminders: { type: Boolean, default: true },
      interviewReminders: { type: Boolean, default: true },
      careerActivity: { type: Boolean, default: true },
      productUpdates: { type: Boolean, default: false }
    }
  },
  {
    timestamps: true
  }
);

const User = mongoose.model("User", userSchema);

module.exports = User;