const InterviewSession = require("../models/InterviewSession");
const Resume = require("../models/Resume");
const {
  generateInterviewQuestions,
  evaluateInterviewSession,
  VALID_QUESTION_COUNT,
  VALID_EXPERIENCE_LEVELS,
  VALID_INTERVIEW_TYPES,
  VALID_DIFFICULTIES,
} = require("../services/interviewService");
const mongoose = require("mongoose");

const isValidSessionId = (sessionId) => mongoose.isValidObjectId(sessionId);

const applyAnswers = (session, answers) => {
  if (!Array.isArray(answers) || answers.length > session.questions.length) {
    return "Answers must be a list matching questions in this session";
  }

  const questionIds = new Set(session.questions.map((question) => question.questionId));
  const submittedIds = new Set();
  for (const entry of answers) {
    if (!entry || typeof entry.questionId !== "string" ||
        typeof entry.answer !== "string" || entry.answer.length > 10000 ||
        !questionIds.has(entry.questionId) || submittedIds.has(entry.questionId)) {
      return "Each answer must include a valid question ID and text no longer than 10,000 characters";
    }
    submittedIds.add(entry.questionId);
  }

  const answerMap = new Map(answers.map((entry) => [entry.questionId, entry.answer]));
  session.questions = session.questions.map((question) => {
    if (answerMap.has(question.questionId)) {
      question.answer = answerMap.get(question.questionId);
    }
    return question;
  });
  return null;
};

const createInterviewSession = async (req, res) => {
  try {
    const {
      role,
      experienceLevel,
      interviewType,
      difficulty,
      questionCount,
      jobDescription,
      resumeId,
    } = req.body || {};

    if (typeof role !== "string" || !role.trim() || role.length > 120) {
      return res.status(400).json({
        success: false,
        message: "Target role is required and must be 120 characters or fewer",
      });
    }

    if (!VALID_QUESTION_COUNT.includes(Number(questionCount))) {
      return res.status(400).json({
        success: false,
        message: "Question count must be 5, 10, or 15",
      });
    }

    if (!VALID_EXPERIENCE_LEVELS.includes(experienceLevel) ||
        !VALID_INTERVIEW_TYPES.includes(interviewType) ||
        !VALID_DIFFICULTIES.includes(difficulty)) {
      return res.status(400).json({
        success: false,
        message: "Experience level, interview type, or difficulty is invalid",
      });
    }

    if (jobDescription !== undefined &&
        (typeof jobDescription !== "string" || jobDescription.length > 15000)) {
      return res.status(400).json({
        success: false,
        message: "Job description must be text no longer than 15,000 characters",
      });
    }

    let selectedResume = null;
    if (resumeId) {
      if (typeof resumeId !== "string" || !mongoose.isValidObjectId(resumeId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid resume",
        });
      }
      selectedResume = await Resume.findOne({
        _id: resumeId,
        user: req.user.userId,
      }).select("title text");

      if (!selectedResume) {
        return res.status(404).json({
          success: false,
          message: "Resume not found",
        });
      }
    }

    const questionSet = await generateInterviewQuestions({
      role,
      experienceLevel,
      interviewType,
      difficulty,
      questionCount: Number(questionCount),
      jobDescription,
      resumeText: selectedResume?.text || "",
    });

    const session = await InterviewSession.create({
      user: req.user.userId,
      role: role.trim(),
      experienceLevel,
      interviewType,
      difficulty,
      questionCount: Number(questionCount),
      jobDescription: jobDescription || "",
      resumeId: selectedResume?._id || null,
      resumeTitle: selectedResume?.title || "",
      questions: questionSet,
    });

    return res.status(201).json({
      success: true,
      message: "Interview session created successfully",
      session,
    });
  } catch (error) {
    console.error("Create Interview Session Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to create interview session",
    });
  }
};

const getInterviewSessions = async (req, res) => {
  try {
    const sessions = await InterviewSession.find({
      user: req.user.userId,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: sessions.length,
      sessions,
    });
  } catch (error) {
    console.error("Get Interview Sessions Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch interview sessions",
    });
  }
};

const getInterviewSession = async (req, res) => {
  if (!isValidSessionId(req.params.sessionId)) {
    return res.status(400).json({ success: false, message: "Invalid interview session" });
  }

  try {
    const session = await InterviewSession.findOne({
      _id: req.params.sessionId,
      user: req.user.userId,
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Interview session not found",
      });
    }

    return res.status(200).json({
      success: true,
      session,
    });
  } catch (error) {
    console.error("Get Interview Session Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch interview session",
    });
  }
};

const saveInterviewAnswers = async (req, res) => {
  if (!isValidSessionId(req.params.sessionId)) {
    return res.status(400).json({ success: false, message: "Invalid interview session" });
  }

  try {
    const { answers } = req.body || {};
    if (!Array.isArray(answers)) {
      return res.status(400).json({ success: false, message: "Answers must be provided as a list" });
    }

    const session = await InterviewSession.findOne({
      _id: req.params.sessionId,
      user: req.user.userId,
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Interview session not found",
      });
    }

    const validationError = applyAnswers(session, answers);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    session.status = session.status === "completed" ? "completed" : "draft";
    await session.save();

    return res.status(200).json({
      success: true,
      message: "Answers saved successfully",
      session,
    });
  } catch (error) {
    console.error("Save Interview Answers Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to save interview answers",
    });
  }
};

const evaluateSession = async (req, res) => {
  if (!isValidSessionId(req.params.sessionId)) {
    return res.status(400).json({ success: false, message: "Invalid interview session" });
  }

  try {
    const session = await InterviewSession.findOne({
      _id: req.params.sessionId,
      user: req.user.userId,
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Interview session not found",
      });
    }

    if (req.body?.answers !== undefined) {
      const validationError = applyAnswers(session, req.body.answers);
      if (validationError) {
        return res.status(400).json({ success: false, message: validationError });
      }
      await session.save();
    }

    const answerMap = session.questions.reduce((acc, question) => {
      acc[question.questionId] = question.answer || "";
      return acc;
    }, {});

    const evaluation = await evaluateInterviewSession({
      session,
      questions: session.questions,
      answerMap,
    });

    session.overallScore = evaluation.overallScore;
    session.summary = evaluation.summary;
    session.strengths = evaluation.strengths;
    session.improvementAreas = evaluation.improvementAreas;
    session.recommendations = evaluation.recommendations;
    session.status = "completed";

    session.questions = session.questions.map((question) => {
      const questionFeedback = evaluation.perQuestionFeedback.find(
        (item) => item.questionId === question.questionId
      ) || {};

      return {
        ...question,
        score: questionFeedback.score ?? null,
        feedback: questionFeedback.feedback || "",
        strengths: questionFeedback.strengths || [],
        improvementAreas: questionFeedback.improvementAreas || [],
      };
    });

    await session.save();

    return res.status(200).json({
      success: true,
      message: "Interview evaluated successfully",
      session,
    });
  } catch (error) {
    console.error("Evaluate Interview Session Error:", error.message);
    const clientError = [
      "Answer at least one question before requesting feedback.",
      "This interview session has no questions to review.",
    ].includes(error.message);
    return res.status(clientError ? 400 : 500).json({
      success: false,
      message: clientError
        ? error.message
        : "Failed to evaluate interview",
    });
  }
};

const deleteInterviewSession = async (req, res) => {
  if (!isValidSessionId(req.params.sessionId)) {
    return res.status(400).json({ success: false, message: "Invalid interview session" });
  }

  try {
    const session = await InterviewSession.findOne({
      _id: req.params.sessionId,
      user: req.user.userId,
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Interview session not found",
      });
    }

    await InterviewSession.deleteOne({ _id: session._id, user: req.user.userId });

    return res.status(200).json({
      success: true,
      message: "Interview session deleted successfully",
    });
  } catch (error) {
    console.error("Delete Interview Session Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to delete interview session",
    });
  }
};

module.exports = {
  createInterviewSession,
  getInterviewSessions,
  getInterviewSession,
  saveInterviewAnswers,
  evaluateSession,
  deleteInterviewSession,
};
