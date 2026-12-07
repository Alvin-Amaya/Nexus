const jwt = require('jsonwebtoken');
const { User } = require('../models');
const HttpError = require('../utils/http-error');

module.exports = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    
    if (!token) throw new HttpError(401, 'Debes iniciar sesión.');
    
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(payload.sub);
    
    if (!user || !user.active) 
      throw new HttpError(401, 'Sesión inválida o usuario inactivo.');
    req.user = user; next();
  } catch (error) { 
    
    next(error instanceof HttpError ? error : new HttpError(401, 'Token inválido o expirado.')); }
};
