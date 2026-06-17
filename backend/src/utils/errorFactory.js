// utils/errorFactory.js

const STATUS_MAP = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  VALIDATION_ERROR: 422,
  INTERNAL_ERROR: 500,
};

/**
 * Create a standardized error object
 * @param {string} type - one of the keys in STATUS_MAP
 * @param {string} message - error message
 * @param {*} details - optional additional info
 * @returns {Error} error with status and type properties
 */
function createError(type, message, details = null) {
  const status = STATUS_MAP[type] || 500;
  const error = new Error(message);
  error.status = status;
  error.type = type;
  error.details = details;
  return error;
}

module.exports = { createError, STATUS_MAP };