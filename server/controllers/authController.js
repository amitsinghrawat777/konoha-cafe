const User = require('../models/User');
const Subscription = require('../models/Subscription');
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });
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

exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const user = await User.create({ name, email, password, role });
    const token = generateToken(user._id);
    const subscription = await getSubscriptionSnapshot();
    res.status(201).json({ success: true, token, user: serializeAuthUser(user, subscription) });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Provide email and password' });
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    const token = generateToken(user._id);
    const subscription = await getSubscriptionSnapshot();
    res.json({ success: true, token, user: serializeAuthUser(user, subscription) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMe = async (req, res) => {
  try {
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
    const user = await User.findById(req.user.id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (req.body.name !== undefined) user.name = String(req.body.name || '').trim();
    if (req.body.avatar !== undefined) user.avatar = req.body.avatar;
    if (req.body.phone !== undefined) user.phone = String(req.body.phone || '').trim();
    if (req.body.email !== undefined) user.email = String(req.body.email || '').trim().toLowerCase();

    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword) {
      const currentPassword = req.body.currentPassword;
      if (!currentPassword) {
        return res.status(400).json({ success: false, message: 'Current password is required to change password' });
      }

      const matched = await user.matchPassword(currentPassword);
      if (!matched) {
        return res.status(401).json({ success: false, message: 'Current password is incorrect' });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
      }

      user.password = newPassword;
    }

    await user.save();
    const subscription = await getSubscriptionSnapshot();
    res.json({ success: true, user: serializeAuthUser(user, subscription) });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.setupMpin = async (req, res) => {
  try {
    const { password, mpin } = req.body;
    if (!mpin || !/^\d{4,6}$/.test(mpin)) {
      return res.status(400).json({ success: false, message: 'MPIN must be 4-6 digits' });
    }
    if (!password) {
      return res.status(400).json({ success: false, message: 'Password required' });
    }
    const user = await User.findById(req.user.id).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Incorrect password' });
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
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ success: false, message: 'Password required' });
    }
    const user = await User.findById(req.user.id).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Incorrect password' });
    }
    user.mpin = undefined;
    user.hasMpin = false;
    await user.save();
    res.json({ success: true, message: 'MPIN removed', hasMpin: false });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
