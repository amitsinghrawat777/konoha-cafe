const User = require('../models/User');
const Subscription = require('../models/Subscription');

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
    const firebaseUser = req.firebaseUser;
    
    if (!firebaseUser || !firebaseUser.uid) {
      return res.status(401).json({ success: false, message: 'Invalid or missing Firebase token' });
    }

    let user = await User.findOne({ firebaseUid: firebaseUser.uid });

    if (!user) {
      // First check if a user with this email exists (e.g., from seed data or previous registration)
      user = await User.findOne({ email: firebaseUser.email });

      if (user) {
        // Link the existing user to this Firebase UID
        user.firebaseUid = firebaseUser.uid;
        await user.save();
      } else {
        // Create an entirely new user
        user = await User.create({
          firebaseUid: firebaseUser.uid,
          name: firebaseUser.name || firebaseUser.email?.split('@')[0] || 'Unknown User',
          email: firebaseUser.email,
          role: 'employee', // Default role for new users
          avatar: firebaseUser.picture || '',
        });
      }
    }

    const subscription = await getSubscriptionSnapshot();
    res.json({ success: true, user: serializeAuthUser(user, subscription) });
  } catch (error) {
    console.error('syncUser error:', error);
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
