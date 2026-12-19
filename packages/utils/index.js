const formatResponse = (res, statusCode, message, data = null) => {
  res.status(statusCode).json({
    success: statusCode >= 200 && statusCode < 300,
    message,
    data,
  });
};

const correlationLogger = (serviceName) => {
  return (req, res, next) => {
    const correlationId = req.headers['x-correlation-id'] || 'N/A';
    req.correlationId = correlationId;
    console.log(`[${serviceName}] [${correlationId}] ${req.method} ${req.originalUrl || req.url}`);
    next();
  };
};

const DEFAULT_CORS_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
];

const getCorsOptions = () => {
  const configured = process.env.CORS_ORIGINS || process.env.CLIENT_URL || '';
  const extraOrigins = configured
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const allowedOrigins = Array.from(new Set([...DEFAULT_CORS_ORIGINS, ...extraOrigins]));
  return { origin: allowedOrigins };
};

const rabbitmq = require('./rabbitmq');
const authMiddleware = require('./authMiddleware');
const cache = require('./cache');

module.exports = { 
  formatResponse,
  authMiddleware,
  correlationLogger,
  getCorsOptions,
  ...cache,
  ...rabbitmq
};
