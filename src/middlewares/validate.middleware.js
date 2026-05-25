import ApiError from '../utils/ApiError.js';

/**
 * Higher-order middleware to run Zod validations against request body, query, and params.
 * Collects all errors and maps them to a formatted ApiError template.
 */
export const validate = (schema) => (req, res, next) => {
  try {
    const parsed = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (!parsed.success) {
      const errorDetails = parsed.error.errors.map((err) => ({
        field: err.path.slice(1).join('.'), // Remove 'body', 'query', or 'params' prefix from path
        message: err.message,
      }));

      return next(new ApiError(400, 'Validation failed', errorDetails));
    }

    // Overwrite with validated data (strips unexpected fields if using strict schemas)
    if (parsed.data.body) req.body = parsed.data.body;
    if (parsed.data.query) req.query = parsed.data.query;
    if (parsed.data.params) req.params = parsed.data.params;

    return next();
  } catch (err) {
    return next(new ApiError(500, err.message));
  }
};
