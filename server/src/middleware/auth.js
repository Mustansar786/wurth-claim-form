const jwt = require('jsonwebtoken');
const User = require('../models/User');

/** Common consumer/public mail providers — never accepted as corporate login */
const BLOCKED_PUBLIC_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.uk',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'aol.com',
  'protonmail.com',
  'proton.me',
  'mail.com',
  'yandex.com',
  'gmx.com',
  'zoho.com',
]);

function getAllowedDomains() {
  return (process.env.ALLOWED_EMAIL_DOMAINS || 'wps-gulf.com')
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
}

function extractEmailDomain(email) {
  const normalized = String(email || '')
    .toLowerCase()
    .trim();
  const at = normalized.lastIndexOf('@');
  if (at < 1 || at === normalized.length - 1) return null;
  // Reject emails with multiple @ or spaces
  if (normalized.indexOf('@') !== at || /\s/.test(normalized)) return null;
  return normalized.slice(at + 1);
}

function isAllowedDomain(email) {
  const domain = extractEmailDomain(email);
  if (!domain) return false;
  if (BLOCKED_PUBLIC_DOMAINS.has(domain)) return false;
  return getAllowedDomains().includes(domain);
}

function authRequired(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.sub;
    req.userRole = payload.role;
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

async function attachUser(req, res, next) {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(401).json({ message: 'User not found' });
    // Defense in depth: revoke access if account email is no longer corporate
    if (!isAllowedDomain(user.email)) {
      return res.status(403).json({
        message: 'Account email is not a permitted corporate domain. Please contact IT.',
      });
    }
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.userRole)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }
    return next();
  };
}

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

module.exports = {
  authRequired,
  attachUser,
  requireRoles,
  signToken,
  isAllowedDomain,
  getAllowedDomains,
  extractEmailDomain,
  BLOCKED_PUBLIC_DOMAINS,
};
