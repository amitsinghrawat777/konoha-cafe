const admin = require('firebase-admin');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

// Initialize Firebase Admin if not already initialized
if (!admin.apps.length) {
  // Use explicit cert path to guarantee it connects regardless of where the script runs from
  const serviceAccount = require('../firebase-service-account.json');
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

// 1. Authenticate the initial Firebase Token for /sync route
const firebaseAuth = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' });
  }

  try {
    const decodedToken = await admin.auth().verifyIdToken(token, true);
    req.firebaseUser = decodedToken;
    req.user = await User.findOne({ firebaseUid: decodedToken.uid });
    next();
  } catch (error) {
    console.error('Firebase token verification error:', error.code || error.message);
    if (error.code === 'auth/id-token-expired') {
      return res.status(401).json({ success: false, message: 'Token expired. Please re-authenticate.', code: 'TOKEN_EXPIRED' });
    }
    if (error.code === 'auth/id-token-revoked') {
      return res.status(401).json({ success: false, message: 'Token revoked. Please log in again.', code: 'TOKEN_REVOKED' });
    }
    return res.status(401).json({ success: false, message: 'Not authorized, token invalid', error: error.message });
  }
};

// 2. Authenticate our custom short-lived JWT for all other routes
const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized, no token' });
    }

    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET || 'secret');
    // Using in-memory attach from decoded to avoid hitting DB constantly
    // But we might still want to fetch DB if critical info changes. For now just construct user object.
    req.user = { id: decoded.id, role: decoded.role }; 
    next();
  } catch (error) {
    console.error('JWT verification error:', error.message);
    return res.status(401).json({ success: false, message: 'Not authorized, token failed', code: error.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID' });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ success: false, message: 'Admin access required' });
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }
  next();
};

module.exports = { protect, firebaseAuth, adminOnly, authorize };
