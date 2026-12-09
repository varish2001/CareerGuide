const Job = require("../models/Job");

const getDashboardStats = async (req, res) => {
    try {
        const userId = req.user.userId;

        // Get all jobs of logged-in user
        const jobs = await Job.find({ user: userId });

        const totalApplications = jobs.length;

        const applied = jobs.filter(
            (job) => job.status === "Applied"
        ).length;

        const interviews = jobs.filter(
            (job) => job.status === "Interview"
        ).length;

        const offers = jobs.filter(
            (job) => job.status === "Offer"
        ).length;

        const rejected = jobs.filter(
            (job) => job.status === "Rejected"
        ).length;

        const withdrawn = jobs.filter(
            (job) => job.status === "Withdrawn"
        ).length;

        res.status(200).json({
            success: true,
            stats: {
                totalApplications,
                applied,
                interviews,
                offers,
                rejected,
                withdrawn
            }
        });

    } catch (error) {
        console.error("Dashboard Stats Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

module.exports = {
    getDashboardStats
};