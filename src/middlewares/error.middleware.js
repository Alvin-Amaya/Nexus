const { ValidationError, 
  UniqueConstraintError, 
  ForeignKeyConstraintError } = require('sequelize');

function notFound(req, res) { 
  res.status(404).json({ 
    success: false, 
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}` }); }

function errorHandler(err, req, res, next) {
  
  if (res.headersSent) return next(err);
  
  let status = err.status || 500; let message = err.message || 'Error interno del servidor';
  
  if (err instanceof UniqueConstraintError) { status = 409; message = 'El registro ya existe.'; }
  else if (err instanceof ValidationError) { status = 400; message = err.errors.map(e => e.message).join(', '); }
  else if (err instanceof ForeignKeyConstraintError) { status = 400; message = 'La referencia indicada no existe o está en uso.'; }
  
  if (status >= 500) console.error(err);
  res.status(status).json({ success: false, message, ...(process.env.NODE_ENV === 'development' && status >= 500 ? { detail: err.message } : {}) });
}

module.exports = { notFound, errorHandler };
