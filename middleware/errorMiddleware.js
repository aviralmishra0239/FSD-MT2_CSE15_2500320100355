/**
 * 404 handler for undefined API routes.
 */
const notFoundHandler = (req, res) => {
  res.status(404).json({ message: 'API route not found' });
};

/**
 * Centralized Express error-handling middleware.
 */
const errorHandler = (err, req, res, _next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Invalid JSON payload' });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid ID format' });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: err.message });
  }
  const statusCode = err.statusCode || err.status || 500;
  return res.status(statusCode).json({
    message: err.message || 'Internal server error'
  });
};

module.exports = {
  notFoundHandler,
  errorHandler
};
