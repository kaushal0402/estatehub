const jwt = require('jsonwebtoken');

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET is required. Set it in backend/.env before starting the server.');
  }
  if (secret.trim().length < 32 || secret.trim() === 'replace_with_a_long_random_secret') {
    throw new Error('JWT_SECRET must be a unique random value of at least 32 characters.');
  }
  return secret.trim();
};

const generateToken = (id) => jwt.sign({ id }, getJwtSecret(), { algorithm: 'HS256', expiresIn: '30d' });

const verifyToken = (token) => jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });

module.exports = { generateToken, getJwtSecret, verifyToken };
