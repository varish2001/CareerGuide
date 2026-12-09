const express = require("express");

const {
    analyzeResume,
    generateCoverLetter
} = require("../controllers/aiController");

const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.post(
    "/analyze-resume/:resumeId",
    protect,
    analyzeResume
);

router.post(
    "/generate-cover-letter",
    protect,
    generateCoverLetter
);


module.exports = router;