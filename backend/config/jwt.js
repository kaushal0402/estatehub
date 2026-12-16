const jwt = require('jsonwebtoken');

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET is required. Set it in backend/.env before starting the server.');
  }
  if (secret.trim().length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long.');
  }
  return secret.trim();
};

const generateToken = (id) => jwt.sign({ id }, getJwtSecret(), { expiresIn: '30d' });

const verifyToken = (token) => jwt.verify(token, getJwtSecret());

module.exports = { generateToken, getJwtSecret, verifyToken };
