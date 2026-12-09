const Job = require("../models/Job");
const mongoose = require("mongoose");

const editableJobFields = [
    "company",
    "position",
    "location",
    "jobType",
    "status",
    "applicationDate",
    "jobUrl",
    "notes"
];

const jobTypes = ["Full-time", "Part-time", "Internship", "Contract"];
const jobStatuses = ["Applied", "Interview", "Offer", "Rejected", "Withdrawn"];

const parseApplicationDate = (value) => {
    if (typeof value !== "string") return null;

    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(value);
    if (!dateMatch || Number.isNaN(Date.parse(value))) return null;

    const [, year, month, day] = dateMatch;
    const calendarDate = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    if (calendarDate.toISOString().slice(0, 10) !== `${year}-${month}-${day}`) return null;

    return new Date(value);
};

const getValidatedJobFields = (body, { partial = false } = {}) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return { error: "Request body must be an object" };
    }

    const fields = Object.keys(body);
    if (partial && fields.length === 0) {
        return { error: "At least one editable field is required" };
    }

    const invalidField = fields.find((field) => !editableJobFields.includes(field));
    if (invalidField) {
        return { error: `Field "${invalidField}" cannot be updated` };
    }

    const updates = {};
    if (!partial) {
        for (const field of ["company", "position"]) {
            if (typeof body[field] !== "string" || !body[field].trim()) {
                return { error: `${field === "company" ? "Company" : "Position"} is required` };
            }
        }
    }

    for (const field of fields) {
        const value = body[field];

        if (field === "jobType") {
            if (typeof value !== "string" || !jobTypes.includes(value)) {
                return { error: "Job type is invalid" };
            }
            updates[field] = value;
            continue;
        }

        if (field === "status") {
            if (typeof value !== "string" || !jobStatuses.includes(value)) {
                return { error: "Application status is invalid" };
            }
            updates[field] = value;
            continue;
        }

        if (field === "applicationDate") {
            const date = parseApplicationDate(value);
            if (!date) {
                return { error: "Application date must be a valid date" };
            }
            updates[field] = date;
            continue;
        }

        if (field === "jobUrl") {
            if (typeof value !== "string") {
                return { error: "Job URL must be a string" };
            }
            const normalizedUrl = value.trim();
            if (normalizedUrl) {
                try {
                    const parsedUrl = new URL(normalizedUrl);
                    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
                        return { error: "Job URL must use HTTP or HTTPS" };
                    }
                } catch (error) {
                    return { error: "Job URL must be a valid HTTP or HTTPS URL" };
                }
            }
            updates[field] = normalizedUrl;
            continue;
        }

        if (typeof value !== "string") {
            return { error: `${field} must be a string` };
        }

        const normalizedValue = value.trim();
        if ((field === "company" || field === "position") && !normalizedValue) {
            return { error: `${field === "company" ? "Company" : "Position"} is required` };
        }
        updates[field] = normalizedValue;
    }

    return { updates };
};

const sendJobError = (res, error, operation) => {
    if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    console.error(`${operation} Error:`, error.message);
    return res.status(500).json({
        success: false,
        message: "Server error"
    });
};

// Create Job
const createJob = async (req, res) => {
    const { updates, error } = getValidatedJobFields(req.body);
    if (error) {
        return res.status(400).json({
            success: false,
            message: error
        });
    }

    try {
        const job = await Job.create({
            user: req.user.userId,
            ...updates
        });

        return res.status(201).json({
            success: true,
            message: "Job added successfully",
            job
        });
    } catch (error) {
        return sendJobError(res, error, "Create Job");
    }
};


// Get all jobs of logged-in user
const getJobs = async (req, res) => {
    try {
        const jobs = await Job.find({
            user: req.user.userId
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: jobs.length,
            jobs
        });

    } catch (error) {
        console.error("Get Jobs Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Update Job
const updateJob = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid application ID"
        });
    }

    const { updates, error } = getValidatedJobFields(req.body, { partial: true });
    if (error) {
        return res.status(400).json({
            success: false,
            message: error
        });
    }

    try {
        const updatedJob = await Job.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user.userId
            },
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedJob) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Job updated successfully",
            job: updatedJob
        });

    } catch (error) {
        return sendJobError(res, error, "Update Job");
    }
};


// Delete Job
const deleteJob = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid application ID"
        });
    }

    try {
        const job = await Job.findOneAndDelete({
            _id: req.params.id,
            user: req.user.userId
        });

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Job deleted successfully"
        });
    } catch (error) {
        return sendJobError(res, error, "Delete Job");
    }
};


module.exports = {
    createJob,
    getJobs,
    updateJob,
    deleteJob
};
