// backend/middleware/auth.js
const jwt = require('jsonwebtoken');

module.exports = function (req, res, next) {
  // Obter token do cabeçalho
  const token = req.header('x-auth-token');

  // Verificar se não há token
  if (!token) {
    return res.status(401).json({ message: 'Nenhum token, autorização negada.' });
  }

  // Verificar token
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET); // JWT_SECRET deve estar configurado no .env

    req.user = decoded.user; // Adiciona o usuário decodificado ao objeto request
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token não é válido.' });
  }
};