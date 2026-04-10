const express = require('express');
const router = express.Router();
const { syncUser, getMe, updateProfile, setupMpin, verifyMpin, removeMpin } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');

router.post('/sync', protect, syncUser);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

router.post('/mpin/setup', protect, authorize('admin', 'counter'), setupMpin);
router.post('/mpin/verify', protect, authorize('admin', 'counter'), verifyMpin);
router.delete('/mpin', protect, authorize('admin', 'counter'), removeMpin);

module.exports = router;
