const express = require("express");

const {
  createInterviewSession,
  getInterviewSessions,
  getInterviewSession,
  saveInterviewAnswers,
  evaluateSession,
  deleteInterviewSession,
} = require("../controllers/interviewController");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/sessions", protect, createInterviewSession);
router.get("/sessions", protect, getInterviewSessions);
router.get("/sessions/:sessionId", protect, getInterviewSession);
router.put("/sessions/:sessionId/answers", protect, saveInterviewAnswers);
router.post("/sessions/:sessionId/evaluate", protect, evaluateSession);
router.delete("/sessions/:sessionId", protect, deleteInterviewSession);

module.exports = router;
