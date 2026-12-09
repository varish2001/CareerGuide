const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        title: {
            type: String,
            required: true,
            trim: true
        },

        fileName: {
            type: String,
            trim: true
        },

        fileUrl: {
            type: String,
            trim: true
        },

        cloudinaryPublicId: {
            type: String,
            trim: true
        },

        text: {
            type: String,
            trim: true
        },

        analysis: {
            score: {
                type: Number,
                default: null
            },

            summary: {
                type: String,
                default: ""
            },

            strengths: {
                type: [String],
                default: []
            },

            weaknesses: {
                type: [String],
                default: []
            },

            suggestions: {
                type: [String],
                default: []
            },

            sectionsDetected: {
                type: [String],
                default: []
            },

            resumeSkills: {
                type: [String],
                default: []
            },

            matchedSkills: {
                type: [String],
                default: []
            },

            matchedKeywords: {
                type: [String],
                default: []
            },

            missingKeywords: {
                type: [String],
                default: []
            },

            scoreCriteria: [{
                criterion: { type: String, required: true },
                points: { type: Number, required: true },
                maxPoints: { type: Number, required: true },
                rationale: { type: String, required: true }
            }],

            methodology: {
                type: String,
                default: ""
            }
        }
    },
    {
        timestamps: true
    }
);

const Resume = mongoose.model("Resume", resumeSchema);

module.exports = Resume;