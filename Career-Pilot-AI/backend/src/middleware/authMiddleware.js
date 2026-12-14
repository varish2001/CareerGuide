const jwt = require("jsonwebtoken");

const protect = (req, res, next) => {
    try {
        // Get token from Authorization header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Not authorized, token missing"
            });
        }

        // Extract token
        const token = authHeader.slice(7).trim();
        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Not authorized, token missing"
            });
        }

        if (!process.env.JWT_SECRET || !process.env.JWT_SECRET.trim()) {
            console.error("Auth middleware error: JWT_SECRET is not configured");
            return res.status(500).json({
                success: false,
                message: "Authentication service unavailable"
            });
        }

        // Verify token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        if (!decoded || !decoded.userId) {
            return res.status(401).json({
                success: false,
                message: "Not authorized, invalid token"
            });
        }

        // Store user information in request
        req.user = decoded;

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Not authorized, invalid token"
        });
    }
};

module.exports = protect;