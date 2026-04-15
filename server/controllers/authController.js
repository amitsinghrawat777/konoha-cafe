const User = require('../models/User');
const Subscription = require('../models/Subscription');
const jwt = require('jsonwebtoken');

const generateTokens = (user) => {
  const accessToken = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_ACCESS_SECRET || 'secret', { expiresIn: '15m' });
  const refreshToken = jwt.sign({ id: user._id }, process.env.JWT_REFRESH_SECRET || 'refresh_secret', { expiresIn: '7d' });
  return { accessToken, refreshToken };
};

const isLiveSubscriptionStatus = (status) => ['active', 'trialing', 'past_due'].includes(status);

const getSubscriptionSnapshot = async () => {
  const fallback = { subscriptionPlan: 'trial', subscriptionStatus: 'trialing' };


  try {
    const subscription = await Subscription.findOne({ scopeKey: 'default' }).select('plan status endDate');
    if (!subscription) return fallback;

    const isExpired = subscription.endDate && new Date(subscription.endDate) < new Date();
    const liveStatuses = ['active', 'trialing'];
    const subscriptionStatus = isExpired && liveStatuses.includes(subscription.status)
      ? 'expired'
      : subscription.status;

    return {
      subscriptionPlan: isLiveSubscriptionStatus(subscriptionStatus) ? subscription.plan : 'trial',
      subscriptionStatus,
    };
  } catch (error) {
    return fallback;
  }
};

const serializeAuthUser = (user, subscription = {}) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar || '',
  hasMpin: !!user.hasMpin,
  phone: user.phone || '',
  subscriptionPlan: subscription.subscriptionPlan || 'trial',
  subscriptionStatus: subscription.subscriptionStatus || 'active',
});

exports.syncUser = async (req, res) => {
  try {
    const { uid, email, name } = req.firebaseUser || {};

    if (!uid || !email) {
      return res.status(401).json({ success: false, message: 'Invalid or missing Firebase token' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    let uidQuery = User.findOne({ firebaseUid: uid });
    if (User.schema.path('restaurant')) {
      uidQuery = uidQuery.populate('restaurant');
    }

    let user = await uidQuery;

    if (!user) {
      let emailQuery = User.findOne({ email: normalizedEmail });
      if (User.schema.path('restaurant')) {
        emailQuery = emailQuery.populate('restaurant');
      }

      user = await emailQuery;

      if (user) {
        user.firebaseUid = uid;
        user.uid = uid;
        user.name = user.name || name || normalizedEmail.split('@')[0];
        user.authProvider = 'google';
        await user.save();
      } else {
        user = await User.create({
          firebaseUid: uid,
          uid,
          email: normalizedEmail,
          name: name || normalizedEmail.split('@')[0],
          role: 'staff',
          authProvider: 'google',
        });
      }
    }

    const ALLOWED_ROLES = ['admin', 'manager', 'counter', 'chef'];
    if (!ALLOWED_ROLES.includes(user.role)) {
      return res.status(403).json({ success: false, message: 'Account pending approval. Please contact an admin.' });
    }

    const { accessToken, refreshToken } = generateTokens(user);

    res.cookie('serveos_refresh', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    const subscription = await getSubscriptionSnapshot();
    res.json({ success: true, token: accessToken, user: serializeAuthUser(user, subscription) });
  } catch (error) {
    console.error('Sync error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMe = async (req, res) => {
  try {
    if (!req.user) {
      // User passed firebase auth but not in DB yet
      return res.status(404).json({ success: false, message: 'User not found in DB' });
    }
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    const subscription = await getSubscriptionSnapshot();
    res.json({ success: true, user: serializeAuthUser(user, subscription) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    if (!req.user) return res.status(404).json({ success: false, message: 'User not found' });
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (req.body.name !== undefined) user.name = String(req.body.name || '').trim();
    if (req.body.avatar !== undefined) user.avatar = req.body.avatar;
    if (req.body.phone !== undefined) user.phone = String(req.body.phone || '').trim();
    
    // Notice we do NOT allow email changes nor password changes here anymore, 
    // as Firebase manages credentials for email and social logins.

    await user.save();
    const subscription = await getSubscriptionSnapshot();
    res.json({ success: true, user: serializeAuthUser(user, subscription) });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.setupMpin = async (req, res) => {
  try {
    const { mpin } = req.body;
    if (!mpin || !/^\d{4,6}$/.test(mpin)) {
      return res.status(400).json({ success: false, message: 'MPIN must be 4-6 digits' });
    }
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    user.mpin = mpin;
    await user.save();
    res.json({ success: true, message: 'MPIN set successfully', hasMpin: true });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.verifyMpin = async (req, res) => {
  try {
    const { mpin } = req.body;
    if (!mpin) return res.status(400).json({ success: false, message: 'MPIN required' });
    const user = await User.findById(req.user.id).select('+mpin');
    if (!user || !user.mpin) {
      return res.status(400).json({ success: false, message: 'MPIN not set' });
    }
    const isMatch = await user.matchMpin(mpin);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Incorrect MPIN' });
    res.json({ success: true, message: 'MPIN verified' });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.removeMpin = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    user.mpin = undefined;
    user.hasMpin = false;
    await user.save();
    res.json({ success: true, message: 'MPIN removed', hasMpin: false });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.refresh = async (req, res) => {
  try {
    const token = req.cookies.serveos_refresh;
    if (!token) return res.status(401).json({ success: false, message: 'Refresh token not found' });

    jwt.verify(token, process.env.JWT_REFRESH_SECRET || 'refresh_secret', async (err, decoded) => {
      if (err) return res.status(403).json({ success: false, message: 'Invalid refresh token' });

      // We explicitly check DB to ensure user is not deleted or banned
      const user = await User.findById(decoded.id);
      if (!user) return res.status(401).json({ success: false, message: 'User not found' });

      const ALLOWED_ROLES = ['admin', 'manager', 'counter', 'chef'];
      if (!ALLOWED_ROLES.includes(user.role)) {
        return res.status(403).json({ success: false, message: 'Account pending approval. Please contact an admin.' });
      }

      const tokens = generateTokens(user);

      res.cookie('serveos_refresh', tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      res.json({ success: true, token: tokens.accessToken });
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.logout = (req, res) => {
  res.cookie('serveos_refresh', '', {
    httpOnly: true,
    expires: new Date(0),
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict'
  });
  res.json({ success: true, message: 'Logged out successfully' });
};
