import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export function signToken(user) {
  const secret = process.env.JWT_SECRET || 'smart-visa-test-jwt-secret-key';
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication token required' });
    }
    const secret = process.env.JWT_SECRET || 'smart-visa-test-jwt-secret-key';
    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid session or account removed' });
    }
    if (user.status === 'blocked') {
      return res.status(403).json({ success: false, message: 'Account has been blocked by administrator' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired authentication token' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Forbidden: insufficient permissions' });
    }
    next();
  };
}
