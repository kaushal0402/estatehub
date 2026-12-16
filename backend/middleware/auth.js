const User = require('../models/User');
const { verifyToken } = require('../config/jwt');

// Protect routes - verify JWT token
const protect = async (req, res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authorized, no token provided' });
  }

  const token = authorization.slice(7).trim();
  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token provided' });
  }

  try {
    const decoded = verifyToken(token);
    if (!decoded?.id) {
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }

    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) {
      return res.status(401).json({ message: 'User no longer exists' });
    }

    next();
  } catch (error) {
    const message = error.name === 'TokenExpiredError'
      ? 'Session expired, please log in again'
      : 'Not authorized, token failed';
    return res.status(401).json({ message });
  }
};

const optionalProtect = async (req, res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization || !authorization.startsWith('Bearer ')) {
    return next();
  }

  try {
    const token = authorization.slice(7).trim();
    if (token) {
      const decoded = verifyToken(token);
      if (decoded?.id) {
        req.user = await User.findById(decoded.id).select('-password');
      }
    }
  } catch {
    req.user = undefined;
  }
  next();
};

module.exports = { protect, optionalProtect };
