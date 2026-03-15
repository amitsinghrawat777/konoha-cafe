const User = require('../models/User');
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });
};

exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const user = await User.create({ name, email, password, role });
    const token = generateToken(user._id);
    res.status(201).json({ success: true, token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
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
    res.json({ success: true, token, user: { id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar, hasMpin: user.hasMpin } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMe = async (req, res) => {
  const user = await User.findById(req.user.id);
  res.json({ success: true, user: { id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar, hasMpin: user.hasMpin } });
};

exports.updateProfile = async (req, res) => {
  try {
    const update = {};
    if (req.body.name) update.name = req.body.name;
    if (req.body.avatar !== undefined) update.avatar = req.body.avatar;
    const user = await User.findByIdAndUpdate(req.user.id, update, { new: true });
    res.json({ success: true, user });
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
