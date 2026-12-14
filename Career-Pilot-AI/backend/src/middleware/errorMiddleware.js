const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return res.end();
  }

  if (error.code === "CORS_ORIGIN_DENIED" || error.statusCode === 403) {
    return res.status(403).json({
      success: false,
      message: "Origin not allowed by CORS"
    });
  }

  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({
      success: false,
      message: "Request body contains invalid JSON"
    });
  }

  if (error.type === "entity.too.large" || error.status === 413) {
    return res.status(413).json({
      success: false,
      message: "Request payload is too large"
    });
  }

  console.error("Unhandled request error:", error.name || "Error");
  return res.status(500).json({
    success: false,
    message: "Server error"
  });
};

module.exports = errorHandler;