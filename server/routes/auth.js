const express = require('express');
const router = express.Router();
const { register, login, getMe, updateProfile, setupMpin, verifyMpin, removeMpin } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

router.post('/mpin/setup', protect, authorize('admin', 'counter'), setupMpin);
router.post('/mpin/verify', protect, authorize('admin', 'counter'), verifyMpin);
router.delete('/mpin', protect, authorize('admin', 'counter'), removeMpin);

module.exports = router;
