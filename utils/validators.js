/**
 * Return true if value is not a non-empty string.
 */
const isBlank = (value) => typeof value !== 'string' || !value.trim();

/**
 * Return true if value cannot be parsed as a finite number.
 */
const isInvalidNumber = (value) =>
  value === undefined ||
  value === null ||
  value === '' ||
  typeof value === 'boolean' ||
  !Number.isFinite(Number(value));

/**
 * Map Mongoose errors to 400 and unexpected errors to 500.
 */
const handleControllerError = (res, error, castMessage) => {
  if (error.name === 'CastError') {
    return res.status(400).json({ message: castMessage || error.message });
  }
  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: error.message });
  }
  return res.status(500).json({ message: error.message || 'Internal server error' });
};

module.exports = {
  isBlank,
  isInvalidNumber,
  handleControllerError
};
