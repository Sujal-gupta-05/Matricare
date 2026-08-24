/**
 * Custom error class carrying an HTTP status code, so route handlers can
 * do `throw new ExpressError(404, "Not found")` / `next(new ExpressError(...))`
 * and let the centralized error handler in app.js turn it into a response.
 */
class ExpressError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.message = message;
  }
}

module.exports = ExpressError;
