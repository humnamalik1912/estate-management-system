export function errorHandler(error, _req, res, _next) {
  console.error(error);
  const status = error.name === "ValidationError" || error.name === "CastError" || error.status === 400
    ? 400
    : error.code === 11000
      ? 409
      : error.code === "LIMIT_FILE_SIZE"
        ? 413
        : error.code === "LIMIT_FILE_COUNT"
          ? 413
      : error.type === "entity.too.large"
        ? 413
      : error.type === "entity.parse.failed"
        ? 400
        : 500;
  res.status(status).json({
    error: status === 400
      ? "Invalid request data"
      : status === 409
        ? "A record with these details already exists"
        : "Internal server error",
  });
}
