const admin = require('firebase-admin');
const User = require('../models/User');

// Initialize Firebase Admin if not already initialized
if (!admin.apps.length) {
  // Use explicit cert path to guarantee it connects regardless of where the script runs from
  const serviceAccount = require('../firebase-service-account.json');
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' });
  }

  try {
    // Verify token with checkRevoked flag set to true
    const decodedToken = await admin.auth().verifyIdToken(token, true);
    req.firebaseUser = decodedToken;
    
    // We only attach to req.user if they exist in MongoDB
    req.user = await User.findOne({ firebaseUid: decodedToken.uid });

    // Pass through to controller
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

module.exports = { protect, adminOnly, authorize };
