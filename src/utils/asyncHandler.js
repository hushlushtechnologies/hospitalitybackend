/**
 * Reusable wrapper to catch unhandled asynchronous promise rejections and forward them directly
 * to the Express global error-handling middleware. Eliminates boilerplates like try-catch.
 */
const asyncHandler = (requestHandler) => {
  return (req, res, next) => {
    Promise.resolve(requestHandler(req, res, next)).catch((err) => next(err));
  };
};

export default asyncHandler;
