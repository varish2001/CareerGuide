const Resume = require("../models/Resume");
const mongoose = require("mongoose");
const cloudinary = require("../config/cloudinary");
const { PDFParse } = require("pdf-parse");

const isCloudinaryUrl = (url, cloudName) => {
    if (!cloudName || url.protocol !== "https:") return false;

    const segments = url.pathname.split("/").filter(Boolean);
    return (
        (url.hostname === "res.cloudinary.com" && segments[0] === cloudName) ||
        (url.hostname === `${cloudName}.res.cloudinary.com` &&
            segments[0] !== undefined)
    );
};

const getPdfFilename = (fileName) => {
    const safeName = String(fileName || "resume.pdf")
        .replace(/[\\/\r\n\0]/g, "_")
        .trim() || "resume.pdf";

    return /\.pdf$/i.test(safeName) ? safeName : `${safeName}.pdf`;
};

const encodeDispositionFilename = (fileName) =>
    encodeURIComponent(fileName).replace(/[!'()*]/g, (character) =>
        `%${character.charCodeAt(0).toString(16).toUpperCase()}`
    );

const extractPdfText = async (buffer) => {
    const parser = new PDFParse({ data: buffer });

    try {
        const result = await parser.getText();
        return result.text;
    } finally {
        await parser.destroy();
    }
};

const isPdfBuffer = (buffer) =>
    Buffer.isBuffer(buffer) &&
    buffer.subarray(0, 1024).includes(Buffer.from("%PDF-"));

const deleteCloudinaryResume = async (publicId) => {
    const result = await cloudinary.uploader.destroy(
        publicId,
        { resource_type: "raw" }
    );

    if (result.result !== "ok" && result.result !== "not found") {
        throw new Error("Cloudinary did not confirm asset deletion");
    }
};



// Create Resume
const createResume = async (req, res) => {
    try {
        const { title } = req.body || {};

        if (typeof title !== "string" || !title.trim() || title.trim().length > 200) {
            return res.status(400).json({
                success: false,
                message: "Resume title is required (up to 200 characters)"
            });
        }

        const resume = await Resume.create({
            user: req.user.userId,
            title: title.trim()
        });

        res.status(201).json({
            success: true,
            message: "Resume created successfully",
            resume
        });

    } catch (error) {
        console.error("Create Resume Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};


// Get user's resumes
const getResumes = async (req, res) => {
    try {
        const resumes = await Resume.find({
            user: req.user.userId
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: resumes.length,
            resumes
        });

    } catch (error) {
        console.error("Get Resumes Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

const getResumeFile = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.resumeId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid resume"
        });
    }

    try {
        const resume = await Resume.findOne({
            _id: req.params.resumeId,
            user: req.user.userId
        }).select("fileUrl fileName");

        if (!resume || !resume.fileUrl) {
            return res.status(404).json({
                success: false,
                message: "Resume file not found"
            });
        }

        const cloudName = cloudinary.config().cloud_name;
        let fileUrl;
        try {
            fileUrl = new URL(resume.fileUrl);
        } catch {
            return res.status(502).json({
                success: false,
                message: "This resume file is unavailable"
            });
        }

        if (!isCloudinaryUrl(fileUrl, cloudName)) {
            return res.status(502).json({
                success: false,
                message: "This resume file is unavailable"
            });
        }

        const abortController = new AbortController();
        const timeout = setTimeout(() => abortController.abort(), 15000);
        try {
            let cloudinaryResponse = await fetch(fileUrl, {
                redirect: "manual",
                signal: abortController.signal
            });

            let redirects = 0;
            while ([301, 302, 303, 307, 308].includes(cloudinaryResponse.status)) {
                if (redirects >= 4) {
                    return res.status(502).json({
                        success: false,
                        message: "This resume file is unavailable"
                    });
                }

                const location = cloudinaryResponse.headers.get("location");
                if (!location) break;

                const redirectedUrl = new URL(location, fileUrl);
                if (!isCloudinaryUrl(redirectedUrl, cloudName)) {
                    return res.status(502).json({
                        success: false,
                        message: "This resume file is unavailable"
                    });
                }

                fileUrl = redirectedUrl;
                cloudinaryResponse = await fetch(fileUrl, {
                    redirect: "manual",
                    signal: abortController.signal
                });
                redirects += 1;
            }

            if (!cloudinaryResponse.ok) {
                const status = cloudinaryResponse.status === 404 ? 404 : 502;
                return res.status(status).json({
                    success: false,
                    message: status === 404
                        ? "The resume file no longer exists"
                        : "Unable to retrieve this resume file"
                });
            }

            const chunks = [];
            let totalBytes = 0;
            const reader = cloudinaryResponse.body.getReader();
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                totalBytes += value.byteLength;
                if (totalBytes > 5 * 1024 * 1024) {
                    await reader.cancel();
                    return res.status(502).json({
                        success: false,
                        message: "The stored resume exceeds the 5 MB file limit"
                    });
                }

                chunks.push(Buffer.from(value));
            }
            const pdf = Buffer.concat(chunks, totalBytes);
            if (!pdf.subarray(0, 1024).includes(Buffer.from("%PDF-"))) {
                return res.status(502).json({
                    success: false,
                    message: "The stored resume is not a valid PDF"
                });
            }

            const fileName = getPdfFilename(resume.fileName);
            const asciiFilename = fileName.replace(/[^\x20-\x7E]|["\\]/g, "_");
            const disposition = req.query.download === "true" ? "attachment" : "inline";

            res.set({
                "Content-Type": "application/pdf",
                "Content-Disposition": `${disposition}; filename="${asciiFilename}"; filename*=UTF-8''${encodeDispositionFilename(fileName)}`,
                "Content-Length": pdf.length,
                "Cache-Control": "private, no-store",
                "X-Content-Type-Options": "nosniff"
            });

            return res.status(200).send(pdf);
        } finally {
            clearTimeout(timeout);
        }
    } catch (error) {
        console.error("Resume file delivery failed:", error.message);
        return res.status(502).json({
            success: false,
            message: "Unable to retrieve this resume file"
        });
    }
};

const deleteResume = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.resumeId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid resume"
        });
    }

    try {
        const resume = await Resume.findOne({
            _id: req.params.resumeId,
            user: req.user.userId
        }).select("cloudinaryPublicId fileUrl");

        if (!resume) {
            return res.status(404).json({
                success: false,
                message: "Resume not found"
            });
        }

        if (resume.fileUrl && !resume.cloudinaryPublicId) {
            return res.status(502).json({
                success: false,
                message: "The stored resume file cannot be safely deleted. Please contact support."
            });
        }

        if (resume.cloudinaryPublicId) {
            try {
                await deleteCloudinaryResume(resume.cloudinaryPublicId);
            } catch (error) {
                console.error("Cloudinary resume deletion failed; resume record was retained.");
                return res.status(502).json({
                    success: false,
                    message: "Unable to delete the stored resume file. Please try again."
                });
            }
        }

        const deletion = await Resume.deleteOne({
            _id: resume._id,
            user: req.user.userId
        });

        if (deletion.deletedCount !== 1) {
            return res.status(404).json({
                success: false,
                message: "Resume not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Resume deleted successfully"
        });
    } catch (error) {
        console.error("Resume deletion failed; resume record was retained.");
        return res.status(500).json({
            success: false,
            message: "Unable to delete this resume right now. Please try again."
        });
    }
};

const uploadResume = async (req, res) => {
    let uploadedPublicId;

    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload a PDF resume"
            });
        }

        if (!isPdfBuffer(req.file.buffer)) {
            return res.status(400).json({
                success: false,
                message: "The uploaded file is not a valid PDF"
            });
        }

        let resumeText;
        try {
            resumeText = (await extractPdfText(req.file.buffer)).trim();
        } catch (error) {
            console.error("Unable to extract text from uploaded resume PDF.");
            return res.status(400).json({
                success: false,
                message: "Unable to read this PDF. Please upload a readable PDF resume."
            });
        }

        if (!resumeText) {
            return res.status(400).json({
                success: false,
                message: "Could not extract text from this PDF"
            });
        }

        // Convert PDF to data URI
        const fileData = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;

        // Upload PDF to Cloudinary
        const result = await cloudinary.uploader.upload(fileData, {
            folder: "career-pilot/resumes",
            resource_type: "raw"
        });
        uploadedPublicId = result.public_id;

        if (!uploadedPublicId || !result.secure_url) {
            throw new Error("Cloudinary did not return the uploaded asset details");
        }

        // Save everything in MongoDB
        const resume = await Resume.create({
            user: req.user.userId,
            title: req.file.originalname,
            fileName: req.file.originalname,
            fileUrl: result.secure_url,
            cloudinaryPublicId: result.public_id,
            text: resumeText
        });

        return res.status(201).json({
            success: true,
            message: "Resume uploaded successfully",
            resume
        });

    } catch (error) {
        if (uploadedPublicId) {
            try {
                await deleteCloudinaryResume(uploadedPublicId);
            } catch (cleanupError) {
                console.error("Cloudinary cleanup after failed resume upload also failed.");
            }
        }

        const cloudinaryConfig = cloudinary.config();
        const credentials = [
            cloudinaryConfig.cloud_name,
            cloudinaryConfig.api_key,
            cloudinaryConfig.api_secret
        ].filter(Boolean);
        const errorDetails = String(error.stack || error.message || "Unknown error");
        const safeErrorDetails = credentials.reduce(
            (details, credential) => details.split(credential).join("[redacted]"),
            errorDetails
        );

        console.error("Upload Resume Error:", safeErrorDetails);
        if (/invalid signature/i.test(error.message || "")) {
            console.error(
                "Cloudinary rejected the upload signature. Verify that CLOUDINARY_API_SECRET is current and matches the configured cloud name and API key."
            );
        }

        return res.status(500).json({
            success: false,
            message: "Resume upload failed"
        });
    }
};


const extractResumeText = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload a PDF resume"
            });
        }

        if (!isPdfBuffer(req.file.buffer)) {
            return res.status(400).json({
                success: false,
                message: "The uploaded file is not a valid PDF"
            });
        }

        let text;
        try {
            text = await extractPdfText(req.file.buffer);
        } catch (error) {
            console.error("Unable to extract text from uploaded resume PDF.");
            return res.status(400).json({
                success: false,
                message: "Unable to read this PDF. Please upload a readable PDF resume."
            });
        }

        if (!text || text.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: "Could not extract text from this PDF"
            });
        }

        res.status(200).json({
            success: true,
            message: "Resume text extracted successfully",
            text
        });

    } catch (error) {
        console.error("PDF Extraction Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to extract resume text"
        });
    }
};




module.exports = {
    createResume,
    getResumes,
    getResumeFile,
    deleteResume,
    uploadResume,
    extractResumeText
};