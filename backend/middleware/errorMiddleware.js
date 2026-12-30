const errorMiddleware = (err, req, res, next) => {
  console.error("API Error:", err.message);

  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";

  if (err.name === "ValidationError") {
    statusCode = 400;

    message = Object.values(err.errors)
      .map(item => item.message)
      .join(", ");
  }

  if (err.code === 11000) {
    statusCode = 409;
    message = "Duplicate value already exists";
  }

  if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid data format";
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development"
      ? { error: err.stack }
      : {})
  });
};

module.exports = errorMiddleware;