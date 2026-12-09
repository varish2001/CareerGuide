const mongoose = require("mongoose");

const interviewQuestionSchema = new mongoose.Schema(
  {
    questionId: {
      type: String,
      required: true,
      trim: true,
    },
    question: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      default: "Medium",
    },
    relevance: {
      type: String,
      default: "",
      trim: true,
    },
    skills: {
      type: [String],
      default: [],
    },
    answerStructure: {
      type: String,
      default: "",
      trim: true,
    },
    explanation: {
      type: String,
      default: "",
      trim: true,
    },
    answer: {
      type: String,
      default: "",
      trim: true,
    },
    score: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    feedback: {
      type: String,
      default: "",
      trim: true,
    },
    strengths: {
      type: [String],
      default: [],
    },
    improvementAreas: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const interviewSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      required: true,
      trim: true,
    },
    experienceLevel: {
      type: String,
      enum: ["Fresher", "Entry-level", "Intermediate"],
      default: "Entry-level",
    },
    interviewType: {
      type: String,
      enum: ["Technical", "HR/Behavioral", "Mixed"],
      default: "Mixed",
    },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      default: "Medium",
    },
    questionCount: {
      type: Number,
      required: true,
      min: 5,
      max: 15,
    },
    jobDescription: {
      type: String,
      default: "",
      trim: true,
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Resume",
      default: null,
    },
    resumeTitle: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: ["draft", "completed"],
      default: "draft",
    },
    questions: {
      type: [interviewQuestionSchema],
      default: [],
    },
    overallScore: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    summary: {
      type: String,
      default: "",
      trim: true,
    },
    strengths: {
      type: [String],
      default: [],
    },
    improvementAreas: {
      type: [String],
      default: [],
    },
    recommendations: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const InterviewSession = mongoose.model("InterviewSession", interviewSessionSchema);

module.exports = InterviewSession;
