module.exports = (req, res, next) => {
  const started = process.hrtime.bigint();
  const requestId = require('crypto').randomUUID();
  res.setHeader('X-Request-Id', requestId);
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
    const record = { level: res.statusCode >= 500 ? 'error' : 'info', event: 'http_request', requestId, method: req.method, path: req.originalUrl.split('?')[0], status: res.statusCode, durationMs: Number(durationMs.toFixed(2)), timestamp: new Date().toISOString() };
    (res.statusCode >= 500 ? console.error : console.log)(JSON.stringify(record));
  });
  next();
};
