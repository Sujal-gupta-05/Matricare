const ExpressError = require("../utils/ExpressError");

/**
 * validate(schema, { onError })  ->  Express middleware
 *
 * Runs a Joi schema against req.body BEFORE the controller.
 *   - success: req.body is replaced by the cleaned/converted value
 *              (trimmed strings, "28" -> 28, unknown fields removed)
 *   - failure: onError(...) if given (form pages -> redirect back with a message),
 *              else JSON 400 for fetch() calls, else ExpressError(400) for the error page.
 */
module.exports = function validate(schema, { onError } = {}) {
  return (req, res, next) => {
    const { value, error } = schema.validate(req.body, {
      abortEarly: false, // collect every field error, not just the first
      stripUnknown: true, // drop fields the schema doesn't declare (mass-assignment protection)
      convert: true, // "28" -> 28, trims, etc.
      errors: { wrap: { label: false } }, // messages read "Age must be..." not "\"Age\" must be..."
    });

    if (!error) {
      req.body = value;
      return next();
    }

    const errors = {};
    for (const d of error.details) {
      const field = d.path.join(".");
      if (!errors[field]) errors[field] = d.message;
    }
    const first = Object.values(errors)[0];

    if (onError) return onError(req, res, first, errors);
    if (req.is("json")) return res.status(400).json({ error: first, errors });
    next(new ExpressError(400, first));
  };
};
