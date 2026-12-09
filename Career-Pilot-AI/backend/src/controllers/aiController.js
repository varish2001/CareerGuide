const Resume = require("../models/Resume");
const mongoose = require("mongoose");
const { analyzeResumeText } = require("../services/resumeAnalysisService");
const { generateCoverLetter: createCoverLetter } = require("../services/coverLetterService");


const analyzeResume = async (req, res) => {
    try {
        const { resumeId } = req.params;
        const { jobDescription } = req.body || {};

        if (!mongoose.isValidObjectId(resumeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid resume"
            });
        }

        if (jobDescription !== undefined &&
            (typeof jobDescription !== "string" || jobDescription.length > 15000)) {
            return res.status(400).json({
                success: false,
                message: "Job description must be text no longer than 15,000 characters"
            });
        }

        const resume = await Resume.findOne({
            _id: resumeId,
            user: req.user.userId
        });

        if (!resume) {
            return res.status(404).json({
                success: false,
                message: "Resume not found"
            });
        }

        if (typeof resume.text !== "string" || !resume.text.trim()) {
            return res.status(400).json({
                success: false,
                message: "Resume text is not available"
            });
        }

        const analysis = analyzeResumeText(resume.text, jobDescription?.trim() || "");
        resume.set("analysis", analysis);

        await resume.save();

        return res.status(200).json({
            success: true,
            message: "Resume analyzed using rule-based heuristics",
            analysis
        });

    } catch (error) {
        console.error("Resume analysis error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to analyze resume"
        });
    }
};

const generateCoverLetter = async (req, res) => {
    try {
        const {
            resumeId,
            company,
            position,
            jobDescription,
            relevantSkills,
            relevantExperience
        } = req.body || {};

        if (typeof company !== "string" || !company.trim() || company.length > 120 ||
            typeof position !== "string" || !position.trim() || position.length > 120) {
            return res.status(400).json({
                success: false,
                message: "Company name and job title are required (maximum 120 characters each)"
            });
        }

        const optionalTextFields = [
            ["jobDescription", jobDescription, 15000],
            ["relevantSkills", relevantSkills, 1500],
            ["relevantExperience", relevantExperience, 3000]
        ];
        for (const [fieldName, value, maxLength] of optionalTextFields) {
            if (value !== undefined && (typeof value !== "string" || value.length > maxLength)) {
                return res.status(400).json({
                    success: false,
                    message: `${fieldName} must be text no longer than ${maxLength} characters`
                });
            }
        }

        let resumeText = "";
        if (resumeId !== undefined && resumeId !== "") {
            if (typeof resumeId !== "string" || !mongoose.isValidObjectId(resumeId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid resume"
                });
            }

            const resume = await Resume.findOne({
                _id: resumeId,
                user: req.user.userId
            });

            if (!resume) {
                return res.status(404).json({
                    success: false,
                    message: "Resume not found"
                });
            }

            resumeText = typeof resume.text === "string" ? resume.text : "";
        }

        const coverLetter = createCoverLetter({
            company: company.trim(),
            position: position.trim(),
            jobDescription: jobDescription?.trim() || "",
            relevantSkills: relevantSkills?.trim() || "",
            relevantExperience: relevantExperience?.trim() || "",
            resumeText
        });

        return res.status(200).json({
            success: true,
            message: "Template-based cover letter generated successfully",
            coverLetter
        });

    } catch (error) {
        console.error("Cover letter generation error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to generate cover letter"
        });
    }
};

module.exports = {
    analyzeResume,
    generateCoverLetter
};
