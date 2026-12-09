const express = require("express");

const {
    createResume,
    getResumes,
    getResumeFile,
    deleteResume,
    uploadResume,
    extractResumeText
} = require("../controllers/resumeController");

const protect = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const router = express.Router();

const handleResumeUpload = (req, res, next) => {
    upload.single("resume")(req, res, (err) => {
        if (err) {
            let message = err.message || "Resume upload failed";

            if (err.code === "LIMIT_FILE_SIZE") {
                message = "Resume must be smaller than 5MB";
            }

            return res.status(400).json({
                success: false,
                message
            });
        }

        next();
    });
};

router.post("/", protect, createResume);

router.get("/", protect, getResumes);

router.get("/:resumeId/file", protect, getResumeFile);

router.delete("/:resumeId", protect, deleteResume);

router.post(
    "/upload",
    protect,
    handleResumeUpload,
    uploadResume
);

router.post(
    "/extract-text",
    protect,
    handleResumeUpload,
    extractResumeText
);

module.exports = router;