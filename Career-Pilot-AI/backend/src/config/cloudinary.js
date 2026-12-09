const path = require("path");
require("dotenv").config({
    path: path.resolve(__dirname, "../../.env"),
    quiet: true
});

const cloudinary = require("cloudinary").v2;

const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || "").trim();
const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
const apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim();

console.info("[Cloudinary] Credential presence:", {
    CLOUDINARY_CLOUD_NAME: Boolean(cloudName),
    CLOUDINARY_API_KEY: Boolean(apiKey),
    CLOUDINARY_API_SECRET: Boolean(apiSecret)
});

cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret
});

module.exports = cloudinary;