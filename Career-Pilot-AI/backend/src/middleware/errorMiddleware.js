const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return res.end();
  }

  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({
      success: false,
      message: "Request body contains invalid JSON"
    });
  }

  console.error("Unhandled request error:", error.name || "Error");
  return res.status(500).json({
    success: false,
    message: "Server error"
  });
};

module.exports = errorHandler;