const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'ems_super_secret_jwt_key_change_in_production';

/**
 * Extract and verify JWT token from Authorization header.
 * Returns null if no token is present; throws if token is invalid.
 */
async function resolveUserFromHeader(authHeader) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.split(' ')[1];
  const decoded = jwt.verify(token, JWT_SECRET);
  const user = await User.findById(decoded.id).select('-password');
  return user;
}

/**
 * Protect route: requires valid Bearer JWT token.
 */
const protect = async (req, res, next) => {
  try {
    const user = await resolveUserFromHeader(req.headers.authorization);
    if (!user) {
      return res.status(401).json({ message: 'Not authorized, token missing or user not found' });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Not authorized, invalid or expired token' });
  }
};

/**
 * Optional authentication: attaches req.user if valid token is provided,
 * otherwise proceeds anonymously.
 */
const optionalAuth = async (req, res, next) => {
  try {
    const user = await resolveUserFromHeader(req.headers.authorization);
    if (user) {
      req.user = user;
    }
  } catch {
    // Ignore invalid token for public endpoints
  }
  next();
};

/**
 * Role authorization middleware factory.
 */
const authorizeRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      message: `Access denied. Required role: ${roles.join(' or ')}`,
    });
  }
  next();
};

module.exports = {
  protect,
  optionalAuth,
  authorizeRoles,
};
