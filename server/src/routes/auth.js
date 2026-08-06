const express = require('express');
const User = require('../models/User');
const {
  signToken,
  isAllowedDomain,
  getAllowedDomains,
  extractEmailDomain,
  BLOCKED_PUBLIC_DOMAINS,
  authRequired,
  attachUser,
} = require('../middleware/auth');

const router = express.Router();

router.get('/allowed-domains', (_req, res) => {
  res.json({
    allowedDomains: getAllowedDomains(),
    message: 'Only WPS / Würth corporate email addresses may sign in. Personal emails (Gmail, Yahoo, Outlook, etc.) are blocked.',
  });
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const domain = extractEmailDomain(email);
    if (!domain) {
      return res.status(400).json({ message: 'Enter a valid corporate email address' });
    }

    if (BLOCKED_PUBLIC_DOMAINS.has(domain)) {
      return res.status(403).json({
        message: `Personal email providers (@${domain}) are not allowed. Sign in with your WPS corporate email (e.g. name@wps-gulf.com).`,
      });
    }

    if (!isAllowedDomain(email)) {
      const allowed = getAllowedDomains().join(', ');
      return res.status(403).json({
        message: `Sign-in is restricted to corporate domains only (${allowed}). Gmail and other personal emails cannot be used.`,
      });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const token = signToken(user);
    return res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', authRequired, attachUser, (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

module.exports = router;
