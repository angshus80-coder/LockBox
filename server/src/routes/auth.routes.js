const express = require('express');
const config = require('../config');
const auth = require('../services/auth.service');
const authMiddleware = require('../middleware/authMiddleware');
const { createRateLimit } = require('../middleware/rateLimitMiddleware');

const router = express.Router();
const loginRateLimit = createRateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: 'Too many login attempts. Try again later.' });
const resetRateLimit = createRateLimit({ windowMs: 15 * 60 * 1000, max: 5, message: 'Too many password reset attempts. Try again later.' });
const setupRateLimit = createRateLimit({ windowMs: 15 * 60 * 1000, max: 5, message: 'Too many setup attempts. Try again later.' });

router.get('/setup/status', (req, res) => {
  res.json({ success: true, setupRequired: !auth.hasAnyUser() });
});

router.post('/setup/first-admin', setupRateLimit, (req, res, next) => {
  try {
    const result = auth.createFirstAdmin({
      email: req.body.email,
      password: req.body.password,
      companyName: req.body.companyName,
      phone: req.body.phone
    });
    res.cookie(config.cookieName, result.token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.nodeEnv === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });
    res.status(201).json({ success: true, user: result.user, token: result.token });
  } catch (err) {
    next(err);
  }
});

router.post('/login', loginRateLimit, (req, res, next) => {
  try {
    const result = auth.authenticate(req.body.email, req.body.password);
    if (!result) return res.status(401).json({ error: 'Invalid email or password.' });
    res.cookie(config.cookieName, result.token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.nodeEnv === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });
    return res.json({ success: true, user: result.user, token: result.token });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie(config.cookieName);
  res.json({ success: true });
});

router.post('/forgot-password', resetRateLimit, (req, res, next) => {
  try {
    const token = auth.requestPasswordReset(req.body.email);
    if (token) auth.sendPasswordResetEmailPreparedOnly(req.body.email, token);
    res.json({ success: true, message: 'If the email exists, reset instructions will be sent.' });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', resetRateLimit, (req, res, next) => {
  try {
    auth.resetPassword(req.body.token, req.body.newPassword);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authMiddleware, (req, res) => {
  res.json({ success: true, user: req.user });
});

module.exports = router;
