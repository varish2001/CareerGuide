const multer = require("multer");

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    const isPdfMimeType = file.mimetype === "application/pdf";
    const isPdfExtension = file.originalname && file.originalname.toLowerCase().endsWith(".pdf");

    if (isPdfMimeType || isPdfExtension) {
        cb(null, true);
    } else {
        cb(new Error("Only PDF files are allowed"), false);
    }
};

const upload = multer({
    storage, 
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

module.exports = upload;